import { relayDepository } from "@levra/shared/addresses";
import { getAddress, type Address } from "viem";

/** The one Relay contract a deposit plan may approve or call, and the origin chains it is pinned on (T-25). */
export type RelayPin = { depository: Address; originChainIds: ReadonlySet<number> };

/** `relayDepository` from `packages/shared` (D-124). */
export const sharedRelayPin = (): RelayPin => ({ depository: getAddress(relayDepository.address), originChainIds: new Set(relayDepository.originChainIds) });
