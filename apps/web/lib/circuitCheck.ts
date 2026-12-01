import type { ClockCheck, GapCheck, RiskCheck, SessionName } from "@levra/shared/api";

/** What the app may say about a circuit answer: the "checked" mark, a difference, or nothing (D-117). */
export type CircuitState = "checked" | "differs" | null;

type MaybeCheck<T> = T | null | undefined;

export function circuitState(check: MaybeCheck<Pick<RiskCheck, "matches">>): CircuitState {
  if (!check) return null;
  return check.matches ? "checked" : "differs";
}

/**
 * The circuit answers for one gap, so it says nothing about another one. At exactly the hard limit the circuit counts
 * the position as healthy and the gap table as liquidated (03), and the line next to the mark follows the table.
 */
export function gapCircuitState(check: MaybeCheck<GapCheck>, shown: { moveBps: number; liquidated: boolean } | null): CircuitState {
  if (!check || !shown || check.moveBps !== shown.moveBps) return null;
  if (!check.matches) return "differs";
  return check.healthyAfterGap === shown.liquidated ? null : "checked";
}

/** Initial proposal: an older clock answer may describe another session. */
export const CLOCK_MAX_AGE_SECONDS = 180;

/** The clock circuit's session, when it agrees with the calendar and is recent. */
export function clockSession(info: { updatedAt: number; clock?: ClockCheck | null } | undefined, now: number): SessionName | null {
  if (!info?.clock?.matches || now - info.updatedAt > CLOCK_MAX_AGE_SECONDS) return null;
  return info.clock.session;
}
