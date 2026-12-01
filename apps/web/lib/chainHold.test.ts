import { describe, expect, it } from "vitest";
import { chainHeld, withChainHold } from "./chainHold";

describe("withChainHold", () => {
  it("holds until the work ends", async () => {
    let finish = () => {};
    const work = withChainHold(() => new Promise<void>((r) => (finish = r)));
    expect(chainHeld()).toBe(true);
    finish();
    await work;
    expect(chainHeld()).toBe(false);
  });
  it("releases when the work fails", async () => {
    await expect(withChainHold(() => Promise.reject(new Error("rejected")))).rejects.toThrow("rejected");
    expect(chainHeld()).toBe(false);
  });
  it("stays held until the last of two ends", async () => {
    let finish = () => {};
    const long = withChainHold(() => new Promise<void>((r) => (finish = r)));
    await withChainHold(async () => {});
    expect(chainHeld()).toBe(true);
    finish();
    await long;
    expect(chainHeld()).toBe(false);
  });
});
