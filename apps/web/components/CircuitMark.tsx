"use client";

import type { CircuitState } from "@/lib/circuitCheck";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { useChain } from "@/lib/useChain";
import { LevraIcon } from "./icons/LevraIcon";

/** Says that a TapeOut circuit gave the same answer, or that it differs, with a link to the processor. */
export function CircuitMark({ state, check, className }: { state: CircuitState; check: { processor: string; circuitId: number } | null | undefined; className?: string }) {
  const m = useT();
  const chain = useChain();
  if (!state || !check) return null;
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]", state === "checked" ? "text-fg-2" : "text-caution", className)}>
      {state === "checked" && <LevraIcon name="verified" size={16} className="text-lime-text" />}
      <span>{state === "checked" ? m.circuit.checked : m.circuit.differs}</span>
      <a href={`${chain.explorer}/address/${check.processor}`} target="_blank" rel="noreferrer" className="font-medium text-fg-2 underline-offset-2 hover:text-fg hover:underline">
        {m.circuit.link(check.circuitId)} ↗
      </a>
    </p>
  );
}
