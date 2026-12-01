import { createContext, useContext } from "react";
import type { Address } from "viem";
import { useAccount } from "wagmi";

/** Whether the visitor is signed in. False without Privy. */
export const SignedInContext = createContext(false);

/**
 * The wallet of the signed-in user. A browser wallet reconnects by itself, also after signing out or an expired
 * session, so a connected address alone does not mean the user is signed in.
 */
export function useUserAddress(): Address | undefined {
  const { address } = useAccount();
  return useContext(SignedInContext) ? address : undefined;
}
