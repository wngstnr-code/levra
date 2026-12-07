"use client";

import type { SessionName } from "@levra/shared/api";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { SessionIcon } from "../icons/SessionIcon";

const tones: Record<SessionName, string> = {
  REGULAR: "text-up",
  PRE_MARKET: "text-caution",
  POST_MARKET: "text-caution",
  OVERNIGHT: "text-lilac-text",
  CLOSED: "text-fg-3",
  UNKNOWN: "text-fg-3",
};

export function SessionBadge({ session, label, warn = false, className }: { session: SessionName; label?: string; warn?: boolean; className?: string }) {
  const m = useT();
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-[13px] font-medium whitespace-nowrap", className)}>
      <SessionIcon session={session} className={warn ? "text-caution" : tones[session]} />
      {label ?? m.session[session]}
    </span>
  );
}
