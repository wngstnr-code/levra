import { externalByChain } from "@levra/shared/addresses";
import { proxyAdminAbi, sanctionsListAbi, xStockAbi } from "@levra/shared/abis";
import type { ChainId } from "@levra/shared/chains";
import { monadChainlinkStocks, stocksByChain, type ChainlinkStock } from "@levra/shared/markets";
import type { Abi, Address, Hex, PublicClient } from "viem";

/**
 * Who controls the xStocks we lend against (BE-105, T-23): for each wrapped xStock, the xStock under it and the
 * sanctions list, the owner, the pauser, the ERC-1967 proxy admin, that admin's owner and the implementation. The
 * monitor alerts when one changes. On 2 December 2026 the owner, pauser and proxy admin owner moved without notice (05).
 */

/** ERC-1967: `bytes32(uint256(keccak256("eip1967.proxy.admin")) - 1)` and the same for the implementation. */
export const ADMIN_SLOT: Hex = "0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103";
export const IMPLEMENTATION_SLOT: Hex = "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc";

/** One control address as read now, in lower case. A failed read is left out, so it never looks like a change. */
export type Control = { key: string; label: string; value: string };

type Watched = { name: string; address: Address; kind: "token" | "sanctions list" };

function xStocksOn(chainId: ChainId): { stocks: ChainlinkStock[]; sanctionsList?: Address } | null {
  if (chainId === 143) return { stocks: Object.values(monadChainlinkStocks), sanctionsList: externalByChain[143].xStocksSanctionsList };
  if (chainId === 196) return { stocks: Object.values(stocksByChain[196]), sanctionsList: externalByChain[196].xStocksSanctionsList };
  return null;
}

/**
 * The address in a storage slot, or null for an empty slot: the contract is not an ERC-1967 proxy (the sanctions list
 * keeps its owner in slot 0), so there is nothing to watch there.
 */
function slotAddress(word: Hex | undefined): string | null {
  if (!word || BigInt(word) === 0n) return null;
  return `0x${word.slice(-40)}`.toLowerCase();
}

const lower = (r: { status: string; result?: unknown }) => (r.status === "success" ? String(r.result).toLowerCase() : null);

export async function readControls(client: PublicClient, chainId: ChainId): Promise<Control[]> {
  const list = xStocksOn(chainId);
  if (!list) return [];
  const assets = await client.multicall({ allowFailure: true, contracts: list.stocks.map((s) => ({ address: s.token, abi: xStockAbi, functionName: "asset" }) as const) });
  const watched: Watched[] = list.stocks.flatMap((s, i) => {
    const asset = assets[i]!;
    return [
      { name: s.tokenSymbol, address: s.token, kind: "token" as const },
      ...(asset.status === "success" ? [{ name: `${s.symbol}x`, address: asset.result as Address, kind: "token" as const }] : []),
    ];
  });
  if (list.sanctionsList) watched.push({ name: "xStocks sanctions list", address: list.sanctionsList, kind: "sanctions list" });

  type RoleRead = { w: Watched; role: string; call: { address: Address; abi: Abi; functionName: string } };
  const roleReads: RoleRead[] = watched.flatMap((w): RoleRead[] =>
    w.kind === "token"
      ? [
          { w, role: "owner", call: { address: w.address, abi: xStockAbi, functionName: "owner" } },
          { w, role: "pauser", call: { address: w.address, abi: xStockAbi, functionName: "pauser" } },
        ]
      : [{ w, role: "owner", call: { address: w.address, abi: sanctionsListAbi, functionName: "owner" } }],
  );
  const [roles, slots] = await Promise.all([
    client.multicall({ allowFailure: true, contracts: roleReads.map((r) => r.call) as never[] }),
    Promise.all(
      watched.map((w) =>
        Promise.all([client.getStorageAt({ address: w.address, slot: ADMIN_SLOT }), client.getStorageAt({ address: w.address, slot: IMPLEMENTATION_SLOT })]).catch(
          () => [undefined, undefined] as const,
        ),
      ),
    ),
  ]);
  const admins = slots.map(([admin]) => slotAddress(admin));
  const adminList = [...new Set(admins.filter((a): a is string => a !== null))];
  const adminOwners = await client.multicall({ allowFailure: true, contracts: adminList.map((a) => ({ address: a as Address, abi: proxyAdminAbi, functionName: "owner" }) as const) });
  const ownerOfAdmin = new Map(adminList.map((a, i) => [a, lower(adminOwners[i]!)]));

  const out: Control[] = [];
  const add = (w: Watched, role: string, value: string | null) => {
    if (value !== null) out.push({ key: `control:${w.address.toLowerCase()}:${role}`, label: `The ${role} of ${w.name} (${w.address})`, value });
  };
  roleReads.forEach((r, i) => add(r.w, r.role, lower(roles[i]!)));
  watched.forEach((w, i) => {
    add(w, "proxy admin", admins[i]!);
    add(w, "implementation", slotAddress(slots[i]![1]));
  });
  // One entry per admin contract, since one admin serves several tokens: one change, one alert. An admin that is a Safe
  // or a key has no owner(), so that read fails and is left out.
  for (const admin of adminList) {
    const owner = ownerOfAdmin.get(admin) ?? null;
    const served = watched.filter((_, i) => admins[i] === admin).map((w) => w.name);
    if (owner !== null) out.push({ key: `control:${admin}:owner`, label: `The owner of the proxy admin ${admin} (upgrades ${served.join(", ")})`, value: owner });
  }
  return out;
}
