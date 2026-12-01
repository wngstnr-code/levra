import { encodeContent, encodePublic, sealReceipt } from "@levra/tapeout";
import { bytesToHex, type Hex } from "viem";
import { privateKeyToAccount, setSignEntropy } from "viem/accounts";
import { describe, expect, it, vi } from "vitest";
import { canSignReceiptKey, createReceiptKey, readReceipt, ReceiptKeyError, restoreReceiptKey } from "./receipts";

const owner = privateKeyToAccount(`0x${"42".repeat(32)}`);
const other = privateKeyToAccount(`0x${"43".repeat(32)}`);
const sign = (message: string) => owner.signMessage({ message });
const txHash: Hex = `0x${"ab".repeat(32)}`;
const content = { subject: "Position closed", body: "NVDA long closed", ts: 1_795_000_000_000, levra: { type: "close", chainId: 196, txHash } };
const item = (payload: Hex) => ({ id: "1", txHash, inboxIndex: "0", payload, sentAt: 1_795_000_000 });
const reason = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof ReceiptKeyError ? e.reason : e));

describe("receipt keys", () => {
  it("signs twice for a new key and once to restore it", async () => {
    const steps: number[] = [];
    const signer = vi.fn(sign);
    const key = await createReceiptKey(owner.address, signer, (s) => steps.push(s));
    expect(signer).toHaveBeenCalledTimes(2);
    expect(steps).toEqual([1, 2]);
    const again = await restoreReceiptKey(owner.address, { publicKey: key.publicKey, keyIndex: 0 }, signer);
    expect(signer).toHaveBeenCalledTimes(3);
    expect(again.secretKey).toEqual(key.secretKey);
  });
  it("refuses a wallet whose two signatures give different keys", async () => {
    let n = 0;
    const unstable = (message: string) => {
      setSignEntropy(`0x${String(++n).padStart(64, "0")}`);
      return sign(message);
    };
    try {
      expect(await reason(createReceiptKey(owner.address, unstable, () => {}))).toBe("unstable");
    } finally {
      // viem cannot switch entropy off again. A fixed value makes signatures repeatable for the other tests.
      setSignEntropy(`0x${"00".repeat(32)}`);
    }
  });
  it("refuses smart wallet signatures and other signers", async () => {
    expect(await reason(createReceiptKey(owner.address, async () => `0x${"11".repeat(200)}`, () => {}))).toBe("unsupported");
    expect(await reason(createReceiptKey(owner.address, (message) => other.signMessage({ message }), () => {}))).toBe("unsupported");
  });
  it("refuses a key other than the registered one", async () => {
    expect(await reason(restoreReceiptKey(owner.address, { publicKey: `0x${"22".repeat(32)}`, keyIndex: 0 }, sign))).toBe("different");
  });
  it("passes on a rejected signature", async () => {
    await expect(createReceiptKey(owner.address, () => Promise.reject(new Error("rejected")), () => {})).rejects.toThrow("rejected");
  });
  it("signs only on the app's own domain", () => {
    expect(canSignReceiptKey("app.levra.finance")).toBe(true);
    expect(canSignReceiptKey("localhost:3000")).toBe(false);
    expect(canSignReceiptKey("app.levra.finance.example")).toBe(false);
  });
});

describe("readReceipt", () => {
  it("opens a receipt with the wallet's key only", async () => {
    const key = await createReceiptKey(owner.address, sign, () => {});
    const stranger = await createReceiptKey(other.address, (message) => other.signMessage({ message }), () => {});
    const sealed = item(sealReceipt(owner.address, key.publicKey, content));
    expect(readReceipt(owner.address, key.secretKey, sealed)).toEqual({ subject: "Position closed", body: "NVDA long closed", close: { chainId: 196, txHash } });
    expect(readReceipt(owner.address, stranger.secretKey, sealed)).toBeNull();
  });
  it("links no transaction for an alert or a broken hash", async () => {
    const key = await createReceiptKey(owner.address, sign, () => {});
    const read = (levra: Record<string, string | number>) => readReceipt(owner.address, key.secretKey, item(sealReceipt(owner.address, key.publicKey, { ...content, levra })));
    expect(read({ type: "alert", key: "196:x" })?.close).toBeNull();
    expect(read({ type: "close", chainId: 196, txHash: "javascript:alert(1)" })?.close).toBeNull();
  });
  it("ignores damaged and unsealed payloads", async () => {
    const key = await createReceiptKey(owner.address, sign, () => {});
    expect(readReceipt(owner.address, key.secretKey, item("0x1234"))).toBeNull();
    expect(readReceipt(owner.address, key.secretKey, item(bytesToHex(encodePublic(encodeContent(content)))))).toBeNull();
  });
});
