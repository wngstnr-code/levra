import type { ReceiptKeyRequest, ReceiptsResponse } from "@levra/shared/api";
import { decodeContent, deriveReceiptKey, LEVRA_TAPEOUT_XLAYER, openReceipt, RECEIPT_KEY_DOMAIN, receiptKeyText, TapeSendError } from "@levra/tapeout";
import { bytesToHex, isHash, type Address, type Hex } from "viem";

export type ReceiptKey = { publicKey: Hex; keyIndex: number; secretKey: Uint8Array };
export type SignText = (text: string) => Promise<Hex>;

/** Why a receipt key could not be used: the wallet signs differently each time, is not an EOA, or gives another key. */
export class ReceiptKeyError extends Error {
  constructor(readonly reason: "unstable" | "unsupported" | "different") {
    super(reason);
    this.name = "ReceiptKeyError";
  }
}

/** The text says to sign it only on the app's own domain, so the app asks for it nowhere else. */
export const canSignReceiptKey = (host: string) => host === RECEIPT_KEY_DOMAIN;

// The hub comes from the shared addresses, not from the API, so the API cannot change what the key is bound to.
const keyInput = (wallet: Address, keyIndex: number) => ({ wallet, hub: LEVRA_TAPEOUT_XLAYER.hub, chainId: LEVRA_TAPEOUT_XLAYER.chainId, keyIndex });

async function deriveKey(wallet: Address, keyIndex: number, sign: SignText): Promise<ReceiptKey> {
  const input = keyInput(wallet, keyIndex);
  const signature = await sign(receiptKeyText(input));
  try {
    const { secretKey, publicKey } = deriveReceiptKey({ ...input, signature });
    return { secretKey, publicKey: bytesToHex(publicKey), keyIndex };
  } catch (e) {
    if (e instanceof TapeSendError) throw new ReceiptKeyError("unsupported");
    throw e;
  }
}

/** A new key, signed for twice: a wallet that signs differently each time could never open its receipts again. */
export async function createReceiptKey(wallet: Address, sign: SignText, onStep: (step: 1 | 2) => void): Promise<ReceiptKey> {
  onStep(1);
  const first = await deriveKey(wallet, 0, sign);
  onStep(2);
  const second = await deriveKey(wallet, 0, sign);
  if (first.publicKey !== second.publicKey) throw new ReceiptKeyError("unstable");
  return first;
}

/** The registered key again, from one signature. Nothing secret is stored, so each page load asks once. */
export async function restoreReceiptKey(wallet: Address, registered: ReceiptKeyRequest, sign: SignText): Promise<ReceiptKey> {
  const key = await deriveKey(wallet, registered.keyIndex, sign);
  if (key.publicKey !== registered.publicKey.toLowerCase()) throw new ReceiptKeyError("different");
  return key;
}

export type OpenedReceipt = { subject: string; body: string; close: { chainId: number; txHash: Hex } | null };

/** Opens one receipt. Null when it was sealed to an older key or cannot be read. */
export function readReceipt(wallet: Address, secretKey: Uint8Array, item: ReceiptsResponse["items"][number]): OpenedReceipt | null {
  try {
    const opened = openReceipt(wallet, secretKey, item.payload as Hex);
    // Anyone can send an unsealed message to an endpoint; Levra always seals its receipts.
    if (opened.kind !== "sealed") return null;
    const { subject, body, levra } = decodeContent(opened.content);
    const close = levra?.type === "close" && typeof levra.chainId === "number" && typeof levra.txHash === "string" && isHash(levra.txHash) ? { chainId: levra.chainId, txHash: levra.txHash } : null;
    return { subject, body, close };
  } catch (e) {
    if (e instanceof TapeSendError) return null;
    throw e;
  }
}
