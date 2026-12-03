import { monadChainlinkStocks } from "@levra/shared/markets";
import { createPublicClient, encodeFunctionData, http, toHex, type Address, type Hex, type PublicClient } from "viem";
import { proxyAdminAbi, xStockAbi } from "@levra/shared/abis";
import { monad } from "viem/chains";
import { describe, expect, it } from "vitest";
import { evaluateControls, type Finding } from "../src/monitor/checks";
import { IMPLEMENTATION_SLOT, readControls } from "../src/monitor/controls";

/**
 * BE-105 on an anvil fork of Monad mainnet: `anvil --fork-url https://rpc.monad.xyz --port 8611`, then run with
 * MONAD_FORK_RPC_URL. The test writes new control addresses into storage, so it finds each slot by tracing the read.
 */
const forkUrl = process.env.MONAD_FORK_RPC_URL;
const client = createPublicClient({ chain: monad, transport: http(forkUrl ?? "http://127.0.0.1:8545", { timeout: 120_000 }) }) as PublicClient;
const rpc = (method: string, params: unknown[]) => client.request({ method: method as never, params: params as never });
const word = (a: Address) => toHex(BigInt(a), { size: 32 });

/** The storage slot of `target` that a view call reads and that holds `value`, from the prestate tracer. */
async function slotHolding(target: Address, data: Hex, value: string): Promise<Hex> {
  const trace = (await rpc("debug_traceCall", [{ to: target, data }, "latest", { tracer: "prestateTracer" }])) as Record<string, { storage?: Record<Hex, Hex> }>;
  const storage = trace[target.toLowerCase()]?.storage ?? {};
  const slot = Object.entries(storage).find(([, v]) => v.toLowerCase().endsWith(value.slice(2).toLowerCase()))?.[0];
  if (!slot) throw new Error(`no slot of ${target} holds ${value}`);
  return slot as Hex;
}

/** The value findings of a read, keyed, as the monitor stores them. */
const values = (controls: Awaited<ReturnType<typeof readControls>>) => new Map(evaluateControls(controls).map((f) => [f.key, f as Extract<Finding, { kind: "value" }>]));

describe.skipIf(!forkUrl)("issuer control changes on a Monad fork (BE-105)", () => {
  it("raises one change for each of owner, pauser, proxy admin owner and implementation, and none when nothing changed", { timeout: 300_000 }, async () => {
    const token = monadChainlinkStocks.QQQ.token;
    const before = await readControls(client, 143);
    // Owner, pauser, proxy admin and implementation of eight tokens, the sanctions list owner, and two proxy admin owners.
    expect(before.length).toBe(35);
    const again = values(await readControls(client, 143));
    const first = values(before);
    expect([...first].filter(([k, f]) => again.get(k)?.value !== f.value)).toEqual([]);

    const admin = first.get(`control:${token.toLowerCase()}:proxy admin`)!.value as Address;
    const owner = first.get(`control:${token.toLowerCase()}:owner`)!.value;
    const pauser = first.get(`control:${token.toLowerCase()}:pauser`)!.value;
    const adminOwner = first.get(`control:${admin}:owner`)!.value;
    const writes: [Address, Hex, Address][] = [
      [token, await slotHolding(token, encodeFunctionData({ abi: xStockAbi, functionName: "owner" }), owner), "0x00000000000000000000000000000000000b1051"],
      [token, await slotHolding(token, encodeFunctionData({ abi: xStockAbi, functionName: "pauser" }), pauser), "0x00000000000000000000000000000000000b1052"],
      [admin, await slotHolding(admin, encodeFunctionData({ abi: proxyAdminAbi, functionName: "owner" }), adminOwner), "0x00000000000000000000000000000000000b1053"],
      [token, IMPLEMENTATION_SLOT, "0x00000000000000000000000000000000000b1054"],
    ];
    const snapshot = await rpc("evm_snapshot", []);
    try {
      // The new implementation runs the same code, so the token still answers owner() and pauser().
      const implementation = first.get(`control:${token.toLowerCase()}:implementation`)!.value as Address;
      await rpc("anvil_setCode", ["0x00000000000000000000000000000000000b1054", await client.getCode({ address: implementation })]);
      for (const [address, slot, value] of writes) await rpc("anvil_setStorageAt", [address, slot, word(value)]);
      const after = values(await readControls(client, 143));
      const missing = [...first.keys()].filter((k) => !after.has(k));
      expect(missing).toEqual([]);
      const changed = [...first].filter(([k, f]) => after.get(k)!.value !== f.value).map(([k, f]) => f.describe(f.value, after.get(k)!.value));
      expect(changed).toHaveLength(4);
      expect(changed.join("\n")).toMatch(/owner of wQQQx .* to 0x00000000000000000000000000000000000b1051/);
      expect(changed.join("\n")).toMatch(/pauser of wQQQx .* to 0x00000000000000000000000000000000000b1052/);
      expect(changed.join("\n")).toMatch(/owner of the proxy admin .* to 0x00000000000000000000000000000000000b1053/);
      expect(changed.join("\n")).toMatch(/implementation of wQQQx .* to 0x00000000000000000000000000000000000b1054/);
      // The proxy admin itself did not move.
      expect(after.get(`control:${token.toLowerCase()}:proxy admin`)?.value).toBe(admin);
    } finally {
      await rpc("evm_revert", [snapshot]);
    }
  });
});
