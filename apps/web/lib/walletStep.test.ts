import { describe, expect, it } from "vitest";
import { isEmbeddedWallet, walletStep } from "./walletStep";

const email = { type: "email" };
const embedded = { type: "wallet", chainType: "ethereum", walletClientType: "privy" };
const external = { type: "wallet", chainType: "ethereum", walletClientType: "rabby_wallet" };
const solana = { type: "wallet", chainType: "solana", walletClientType: "privy" };

describe("walletStep", () => {
  it("logs in without a user", () => expect(walletStep(null)).toBe("login"));
  it("creates a wallet after a login that has none", () => {
    expect(walletStep({ linkedAccounts: [email] })).toBe("create");
    expect(walletStep({ linkedAccounts: [email, solana] })).toBe("create");
  });
  it("connects an external wallet that is linked but not connected", () => expect(walletStep({ linkedAccounts: [external] })).toBe("connect"));
  it("brings the Privy wallet back first", () => expect(walletStep({ linkedAccounts: [external, embedded] })).toBe("reconnect"));
});

describe("isEmbeddedWallet", () => {
  it("takes both Privy wallet kinds on Ethereum only", () => {
    expect(isEmbeddedWallet(embedded)).toBe(true);
    expect(isEmbeddedWallet({ ...embedded, walletClientType: "privy-v2" })).toBe(true);
    expect(isEmbeddedWallet(solana)).toBe(false);
    expect(isEmbeddedWallet(external)).toBe(false);
  });
});
