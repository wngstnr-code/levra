type LinkedAccount = { type: string; chainType?: string; walletClientType?: string | null };

/** What sign-in has to do next: log in, create the missing wallet, bring the Privy wallet back, or connect an external one. */
export type WalletStep = "login" | "create" | "reconnect" | "connect";

export function isEmbeddedWallet(a: LinkedAccount): boolean {
  return a.type === "wallet" && a.chainType === "ethereum" && (a.walletClientType === "privy" || a.walletClientType === "privy-v2");
}

/** Privy ignores `login()` for a user who is already logged in, so a missing wallet needs its own step. */
export function walletStep(user: { linkedAccounts: readonly LinkedAccount[] } | null): WalletStep {
  if (!user) return "login";
  if (user.linkedAccounts.some(isEmbeddedWallet)) return "reconnect";
  return user.linkedAccounts.some((a) => a.type === "wallet" && a.chainType === "ethereum") ? "connect" : "create";
}
