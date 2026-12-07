import type { SessionName } from "@levra/shared/api";
import { cn } from "@/lib/cn";

/**
 * A small mark per US session, drawn in the session's colour: a live candle while the market is open, a rising sun
 * before it, a setting sun after it, a moon overnight and a lock when it is closed.
 */
const paths: Record<SessionName, React.ReactNode> = {
  REGULAR: (
    <>
      <path d="M8 2.5v2.2M8 11.3v2.2" />
      <rect x="5.6" y="4.7" width="4.8" height="6.6" rx="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  PRE_MARKET: (
    <>
      <path d="M2.5 12h11M4.6 12a3.4 3.4 0 0 1 6.8 0" />
      <path d="M8 3.2v2M3.6 5.6l1.3 1.3M12.4 5.6l-1.3 1.3" />
    </>
  ),
  POST_MARKET: (
    <>
      <path d="M2.5 12h11M4.6 12a3.4 3.4 0 0 1 6.8 0" />
      <path d="M8 2.8v3.2M6.4 4.6 8 6.2l1.6-1.6" />
    </>
  ),
  OVERNIGHT: <path d="M12.6 9.6A5 5 0 0 1 6.4 3.4a5 5 0 1 0 6.2 6.2Z" fill="currentColor" stroke="none" />,
  CLOSED: (
    <>
      <rect x="4" y="7.2" width="8" height="6" rx="1.4" fill="currentColor" stroke="none" />
      <path d="M5.8 7.2V5.6a2.2 2.2 0 0 1 4.4 0v1.6" />
    </>
  ),
  UNKNOWN: (
    <>
      <circle cx="8" cy="8" r="5" />
      <path d="M6.6 6.6a1.4 1.4 0 1 1 2 1.3c-.4.2-.6.5-.6.9v.4M8 11.2v.1" />
    </>
  ),
};

export function SessionIcon({ session, className }: { session: SessionName; className?: string }) {
  return (
    <span aria-hidden className={cn("relative inline-flex size-4 shrink-0 items-center justify-center", className)}>
      {session === "REGULAR" && <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-25 [animation-duration:2.4s] motion-reduce:hidden" />}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="relative size-4">
        {paths[session]}
      </svg>
    </span>
  );
}
