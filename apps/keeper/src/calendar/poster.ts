import { observedClosedStretches, type Db } from "@levra/db";
import { riskManagerAbi } from "@levra/shared/abis";
import { FEED_SCHEDULE, nextCloseAfter, scheduleFromStretches, type SessionSchedule } from "@levra/shared/calendar";
import type { Deployment } from "@levra/shared/deployments";
import { type Account, type Chain, type PublicClient, type Transport, type WalletClient } from "viem";
import type { Job } from "../runner";
import { checkClose, clockAlerts, type ClockSource } from "./clock-circuit";

/** RiskManager: MAX_CLOSE_HORIZON and CLOSE_GRACE, in seconds. */
const MAX_CLOSE_HORIZON = 8 * 86_400;
const CLOSE_GRACE = 3_600;
/** Monad charges the gas limit (02), so the margin over the estimate stays small. */
const GAS_MARGIN_PCT = 15n;

export type CloseDecision = { action: "post"; value: number; reason: string } | { action: "skip"; reason: string };

/**
 * What to post, from the close on chain and the next close by the calendar. Unix seconds. A close that has just passed
 * stays on chain through the contract's grace hour, so the closed regime does not end early.
 */
export function decideNextClose(p: { now: number; current: number; next: number }): CloseDecision {
  if (p.current !== 0 && p.current <= p.now && p.now < p.current + CLOSE_GRACE) {
    return { action: "skip", reason: `the close at ${p.current} passed less than an hour ago` };
  }
  if (p.next === p.current) return { action: "skip", reason: `${p.current} on chain is the next close` };
  if (p.next > p.now + MAX_CLOSE_HORIZON) return { action: "skip", reason: `the next close at ${p.next} is beyond the contract's 8-day horizon` };
  return { action: "post", value: p.next, reason: p.current > p.now ? `corrected from ${p.current}` : "the previous close passed" };
}

/** The schedule of one chain, learned from that chain's recorded oracle sessions. */
export type ScheduleSource = (db: Db, chainId: number) => Promise<SessionSchedule>;

/** The Anchored schedule from the weekends and holidays in the oracle logger data; the regular close until one is seen. */
export const scheduleFromLogger: ScheduleSource = async (db, chainId) => scheduleFromStretches(await observedClosedStretches(db, chainId));

/**
 * The schedule the oracles of new positions follow on every chain: the Chainlink feeds, which have no session field, so
 * their fixed weekly freeze (04, BE-30). Monad moved from Anchored to these feeds (D-121); its freeze is taken to be X
 * Layer's until the first Monad weekend is recorded (BE-103). `scheduleFromLogger` stays for Anchored's own data.
 */
export const scheduleForChain: ScheduleSource = async () => FEED_SCHEDULE;

export type CalendarPosterOptions = {
  client: PublicClient;
  wallet: WalletClient<Transport, Chain, Account>;
  deployment: Deployment;
  schedule?: ScheduleSource;
  intervalMs?: number;
  /**
   * X Layer (D-113): the Wall Street Clock circuit checks each close before it is posted. On a difference or an unreadable
   * circuit the calendar.ts close is still posted (opening is the only thing a wrong close can affect) and the team is told.
   */
  clock?: { read: ClockSource; chainName: string; tell: (text: string) => Promise<void> };
};

/**
 * Keeps `nextCloseAt` on `RiskManager` at the next close of the chain's oracle (BE-30). The time comes from the exchange
 * calendar and the chain's schedule, never from a table of dates in the code. Uses the chain's clock.
 */
export function createCalendarPoster({ client, wallet, deployment, schedule = scheduleForChain, intervalMs = 600_000, clock }: CalendarPosterOptions): Job {
  const alertFor = clock ? clockAlerts(clock.chainName) : undefined;
  return {
    name: "calendar",
    intervalMs,
    async run({ db, chainId, logger }) {
      const poster = await client.readContract({ address: deployment.riskManager, abi: riskManagerAbi, functionName: "calendarPoster" });
      if (poster.toLowerCase() !== wallet.account.address.toLowerCase()) {
        throw new Error(`Key ${wallet.account.address} is not the calendar poster (${poster})`);
      }
      const [block, current, sched] = await Promise.all([
        client.getBlock({ blockTag: "latest" }),
        client.readContract({ address: deployment.riskManager, abi: riskManagerAbi, functionName: "nextCloseAt" }),
        schedule(db, chainId),
      ]);
      const now = Number(block.timestamp);
      const next = nextCloseAfter(now, sched);
      const decision = decideNextClose({ now, current: Number(current), next });
      const check = clock ? await checkClose(now, sched, next, clock.read) : undefined;
      const text = check && alertFor?.(check);
      if (clock && text) {
        logger.warn({ check }, text);
        await clock.tell(text).catch((err: unknown) => logger.error({ err }, "could not tell the team about the clock circuit"));
      }
      const entry = { now, current: Number(current), next, schedule: sched, ...(check ? { clock: check } : {}), ...decision };
      if (decision.action === "skip") return entry;

      const request = { address: deployment.riskManager, abi: riskManagerAbi, functionName: "setNextCloseAt", args: [BigInt(decision.value)] } as const;
      const gas = await client.estimateContractGas({ ...request, account: wallet.account });
      const hash = await wallet.writeContract({ ...request, gas: gas + (gas * GAS_MARGIN_PCT) / 100n });
      const receipt = await client.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") throw new Error(`setNextCloseAt reverted: ${hash}`);
      logger.info({ ...entry, tx: hash }, "nextCloseAt posted");
      return { ...entry, tx: hash };
    },
  };
}
