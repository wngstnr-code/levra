import type { ClockCheck, GapCheck } from "@levra/shared/api";
import { describe, expect, it } from "vitest";
import { circuitState, CLOCK_MAX_AGE_SECONDS, clockSession, gapCircuitState } from "./circuitCheck";

const ref = { processor: "0x4D5Bf68e1362046B0281b9bA678345b7FD2aAa5c", circuitId: 2 } as const;
const gap: GapCheck = { ...ref, moveBps: -1700, healthyAfterGap: true, matches: true };
const clock: ClockCheck = { ...ref, circuitId: 1, session: "PRE_MARKET", holiday: false, weekend: false, earlyClose: false, matches: true };

describe("circuitState", () => {
  it("shows nothing without an answer", () => {
    expect(circuitState(null)).toBeNull();
    expect(circuitState(undefined)).toBeNull();
  });
  it("never shows the mark when the circuit disagrees", () => {
    expect(circuitState({ matches: true })).toBe("checked");
    expect(circuitState({ matches: false })).toBe("differs");
  });
});

describe("gapCircuitState", () => {
  it("marks the same gap with the same answer", () => {
    expect(gapCircuitState(gap, { moveBps: -1700, liquidated: false })).toBe("checked");
    expect(gapCircuitState({ ...gap, healthyAfterGap: false }, { moveBps: -1700, liquidated: true })).toBe("checked");
  });
  it("says nothing about another gap", () => expect(gapCircuitState(gap, { moveBps: -2000, liquidated: false })).toBeNull());
  it("shows no mark at exactly the hard limit", () => expect(gapCircuitState(gap, { moveBps: -1700, liquidated: true })).toBeNull());
  it("reports a difference", () => expect(gapCircuitState({ ...gap, matches: false }, { moveBps: -1700, liquidated: false })).toBe("differs"));
  it("shows nothing without an answer or a gap", () => {
    expect(gapCircuitState(null, { moveBps: -1700, liquidated: false })).toBeNull();
    expect(gapCircuitState(gap, null)).toBeNull();
  });
});

describe("clockSession", () => {
  it("gives a recent, matching session", () => expect(clockSession({ updatedAt: 1000, clock }, 1000 + CLOCK_MAX_AGE_SECONDS)).toBe("PRE_MARKET"));
  it("ignores an old or differing answer, and chains without a clock", () => {
    expect(clockSession({ updatedAt: 1000, clock }, 1001 + CLOCK_MAX_AGE_SECONDS)).toBeNull();
    expect(clockSession({ updatedAt: 1000, clock: { ...clock, matches: false } }, 1000)).toBeNull();
    expect(clockSession({ updatedAt: 1000, clock: null }, 1000)).toBeNull();
    expect(clockSession({ updatedAt: 1000 }, 1000)).toBeNull();
    expect(clockSession(undefined, 1000)).toBeNull();
  });
});
