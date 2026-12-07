"use client";

import type { TokenDepositPlan } from "@levra/shared/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { erc20Abi, isAddress, type Address, type Hex } from "viem";
import { useBalance, useConfig, useReadContracts } from "wagmi";
import { useBridgeChains } from "@/lib/api/hooks";
import { bridgeViemChain } from "@/lib/bridgeChains";
import { withChainHold } from "@/lib/chainHold";
import { cn } from "@/lib/cn";
import { describeError } from "@/lib/contractErrors";
import { useT } from "@/lib/i18n";
import { checkTokenPlan, loadTokenDeposit, NATIVE, planExpired, unixNow, planTokenDeposit, runTokenPlan, saveTokenDeposit, tokenDepositStatus, tokenOutcome, UnsafeTokenPlanError, type SavedTokenDeposit, type TokenStep } from "@/lib/tokenDeposit";
import { formatDuration, formatToken, parseAmount } from "@/lib/units";
import { useChain } from "@/lib/useChain";
import { useNowSeconds } from "@/lib/useNow";
import { useGatedAction } from "../gate/Compliance";
import { Skeleton } from "../ui/Skeleton";

const USDC_DECIMALS = 6;

function explorerTx(chainId: number, hash: Hex): string | null {
  const url = bridgeViemChain(chainId)?.blockExplorers?.default.url;
  return url ? `${url}/tx/${hash}` : null;
}

const labelCls = "text-xs font-semibold tracking-wide text-ink/60 uppercase";
const boxCls = "squircle h-12 w-full rounded-panel bg-ink/8 px-4 text-[15px] font-semibold outline-none";

/**
 * Any token Relay takes on another network, delivered here as USDC (FE-103, D-124). The wallet picks the network and
 * either its native token or a token address; the API plans an exact approval and a deposit into Relay's depository,
 * which the app checks again before the wallet signs.
 */
export function TokenDepositForm({ user, fromChainIds }: { user: Address; fromChainIds: number[] }) {
  const m = useT();
  const t = m.tokenDeposit;
  const chain = useChain();
  const config = useConfig();
  const now = useNowSeconds();
  const options = fromChainIds.map((id) => bridgeViemChain(id)).filter((c): c is NonNullable<typeof c> => !!c);
  const [fromId, setFromId] = useState<number | null>(null);
  const from = options.find((c) => c.id === fromId) ?? options[0] ?? null;
  const [kind, setKind] = useState<"native" | "custom">("native");
  const [customText, setCustomText] = useState("");
  const custom = isAddress(customText.trim()) ? (customText.trim() as Address) : null;
  const inputToken: Address | null = kind === "native" ? NATIVE : custom;

  const meta = useReadContracts({
    contracts: custom ? (["symbol", "decimals", "balanceOf"] as const).map((fn) => ({ address: custom, abi: erc20Abi, functionName: fn, args: fn === "balanceOf" ? [user] : undefined, chainId: from?.id })) : [],
    query: { enabled: kind === "custom" && !!custom && !!from },
  });
  const native = useBalance({ address: user, chainId: from?.id, query: { enabled: kind === "native" && !!from } });
  const tokenInfo =
    kind === "native"
      ? from && { symbol: from.nativeCurrency.symbol, decimals: from.nativeCurrency.decimals, balance: native.data?.value }
      : meta.data && meta.data.every((r) => r.status === "success")
        ? { symbol: meta.data[0]!.result as string, decimals: Number(meta.data[1]!.result), balance: meta.data[2]!.result as unknown as bigint }
        : null;
  const notToken = kind === "custom" && !!custom && meta.isFetched && !tokenInfo;

  const [amountText, setAmountText] = useState("");
  const amount = tokenInfo ? parseAmount(amountText, tokenInfo.decimals) : null;
  const tooMuch = amount !== null && tokenInfo?.balance !== undefined && amount > tokenInfo.balance;
  const [step, setStep] = useState<TokenStep | null>(null);
  const [sent, setSentState] = useState<SavedTokenDeposit | null>(() => loadTokenDeposit(user));
  const setSent = (d: SavedTokenDeposit | null) => {
    setSentState(d);
    saveTokenDeposit(user, d);
  };
  const gated = useGatedAction();

  const request = () => ({ fromChainId: from!.id, inputToken: inputToken!, amountRaw: amount!.toString(), depositor: user, recipient: user });
  const want = () => ({ fromChainId: from!.id, toChainId: chain.id, inputToken: inputToken!, amountRaw: amount!, depositor: user });
  const plan = useMutation({ mutationFn: () => planTokenDeposit(chain.id, request()) });
  const send = useMutation({
    mutationFn: async (shown: TokenDepositPlan) => {
      // A plan is fresh for a short time only; ask again right before the wallet starts, so the first signature is on
      // a current price (03: ask again after expiresAt).
      let p = shown;
      if (planExpired(shown)) {
        setStep("quoting");
        p = await planTokenDeposit(chain.id, request());
      }
      checkTokenPlan(p, want());
      const hash = await withChainHold(() => runTokenPlan(config, user, p, setStep));
      const label = `${amountText} ${tokenInfo?.symbol ?? ""} · ${from?.name ?? ""}`;
      return { requestId: p.requestId as Hex, fromChainId: p.fromChainId, toChainId: p.toChainId, depositHash: hash, label, at: unixNow() };
    },
    onSuccess: (d) => setSent(d),
    onSettled: () => setStep(null),
  });
  const status = useQuery({
    queryKey: ["tokenDepositStatus", sent?.requestId],
    queryFn: ({ signal }) => tokenDepositStatus(sent!.requestId, signal),
    enabled: !!sent,
    refetchInterval: (q) => (q.state.data?.terminal ? false : 5_000),
  });

  const reset = () => {
    setSent(null);
    plan.reset();
    send.reset();
    setAmountText("");
  };

  if (sent) {
    const s = status.data;
    const outcome = tokenOutcome(s);
    const depositUrl = explorerTx(sent.fromChainId, sent.depositHash);
    const fillUrl = s?.fillTxHash ? explorerTx(sent.toChainId, s.fillTxHash as Hex) : null;
    return (
      <div className="flex flex-col gap-3.5" role="status">
        <p className={labelCls}>{m.deposit.status}</p>
        <p className="text-display text-[26px] leading-tight font-semibold">{t.states[outcome]}</p>
        <p className="text-sm text-ink/70">{sent.label}</p>
        {outcome === "refunded" && <p className="text-sm text-ink/70">{t.refundedBody}</p>}
        {outcome === "failed" && <p className="text-sm text-ink/70">{s?.description ?? t.failedBody}</p>}
        {status.isError && <p className="text-sm">{describeError(status.error, m)}</p>}
        <div className="flex flex-wrap gap-4 text-sm font-semibold">
          {depositUrl && (
            <a href={depositUrl} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
              {t.viewDeposit} ↗
            </a>
          )}
          {fillUrl && (
            <a href={fillUrl} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
              {t.viewFill} ↗
            </a>
          )}
        </div>
        {s?.terminal && (
          <button onClick={reset} className="text-left text-sm font-semibold underline-offset-2 hover:underline">
            {t.newDeposit}
          </button>
        )}
      </div>
    );
  }

  const p = plan.data;
  if (p && tokenInfo) {
    const busy = send.isPending;
    const left = Math.max(0, Math.floor(p.expiresAt / 1000) - now);
    return (
      <div className="flex flex-col gap-3.5">
        <p className={labelCls}>{t.youReceive}</p>
        <p className="text-display text-[32px] leading-none font-semibold">{formatToken(p.expectedReceivedRaw, USDC_DECIMALS, 2)} USDC</p>
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink/60">{t.youSend}</dt>
            <dd className="font-semibold">
              {formatToken(p.amountRaw, tokenInfo.decimals, Math.min(6, tokenInfo.decimals))} {tokenInfo.symbol}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink/60">{t.atLeast}</dt>
            <dd className="font-semibold">{formatToken(p.minReceivedRaw, USDC_DECIMALS, 2)} USDC</dd>
          </div>
          {p.estimatedSeconds !== null && (
            <div className="flex justify-between">
              <dt className="text-ink/60">{t.time}</dt>
              <dd className="font-semibold">{t.about(formatDuration(Math.max(1, p.estimatedSeconds)))}</dd>
            </div>
          )}
        </dl>
        <p className="text-[13px] text-ink/70">{t.how}</p>
        <p className="text-[13px] text-ink/60">{left > 0 ? t.refreshesIn(formatDuration(left)) : t.refreshed}</p>
        {step && <p className="text-sm font-semibold">{t.steps[step]}</p>}
        {send.isError && <p className="text-sm">{send.error instanceof UnsafeTokenPlanError ? t.unsafe : describeError(send.error, m)}</p>}
        <button onClick={() => send.mutate(p)} disabled={busy} className="squircle h-14 rounded-full bg-ink text-base font-semibold text-lilac disabled:opacity-40">
          {t.send}
        </button>
        <button onClick={() => plan.reset()} disabled={busy} className="text-sm font-semibold underline-offset-2 hover:underline disabled:opacity-40">
          {t.edit}
        </button>
      </div>
    );
  }

  if (options.length === 0) return <Skeleton className="h-56 w-full rounded-panel bg-ink/10" />;
  const canPlan = !!from && !!inputToken && !!tokenInfo && amount !== null && amount > 0n && !tooMuch && !plan.isPending;
  return (
    <div className="flex flex-col gap-3.5">
      <label className="block space-y-1.5">
        <span className={labelCls}>{m.bridge.fromNetwork}</span>
        <select value={from?.id ?? ""} onChange={(e) => { setFromId(Number(e.target.value)); plan.reset(); }} className={boxCls}>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5">
        <span className={labelCls}>{t.token}</span>
        <select value={kind} onChange={(e) => setKind(e.target.value as "native" | "custom")} className={boxCls}>
          <option value="native">{t.native(from?.nativeCurrency.symbol ?? "")}</option>
          <option value="custom">{t.custom}</option>
        </select>
      </label>
      {kind === "custom" && (
        <label className="block space-y-1.5">
          <input autoComplete="off" spellCheck={false} placeholder={t.customPlaceholder} value={customText} onChange={(e) => setCustomText(e.target.value)} className={cn(boxCls, "placeholder:text-ink/30")} />
          <span className="block text-[13px] text-ink/60">{notToken ? t.notToken : tokenInfo ? tokenInfo.symbol : ""}</span>
        </label>
      )}
      <label className="block space-y-1.5">
        <span className={labelCls}>{m.deposit.amount}</span>
        <input inputMode="decimal" autoComplete="off" placeholder="0.00" value={amountText} onChange={(e) => setAmountText(e.target.value)} className="squircle h-14 w-full rounded-panel bg-ink/8 px-4 text-[22px] font-semibold outline-none placeholder:text-ink/30" />
        {tokenInfo?.balance !== undefined && (
          <span className={cn("block text-[13px]", tooMuch ? "font-semibold" : "text-ink/60")}>
            {(tooMuch ? t.overBalance : t.balance)(`${formatToken(tokenInfo.balance, tokenInfo.decimals, Math.min(6, tokenInfo.decimals))} ${tokenInfo.symbol}`)}
          </span>
        )}
      </label>
      {plan.isError && <p className="text-sm">{describeError(plan.error, m)}</p>}
      <button onClick={gated?.onClick ?? (() => plan.mutate())} disabled={gated ? !gated.onClick : !canPlan} className="squircle h-14 rounded-full bg-ink text-base font-semibold text-lilac disabled:opacity-40">
        {gated?.label ?? (plan.isPending ? t.gettingPlan : t.getPlan)}
      </button>
    </div>
  );
}

/** Shows the token form when the API has token deposits on (`tokenDeposit` in `bridge/chains`). */
export function useTokenDepositChains(): number[] | null {
  const chains = useBridgeChains();
  return chains.data?.tokenDeposit?.fromChainIds ?? null;
}
