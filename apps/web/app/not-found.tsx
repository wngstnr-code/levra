"use client";

import { AppShell } from "@/components/AppShell";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useT } from "@/lib/i18n";
import { useChainHref } from "@/lib/useChain";

export default function NotFound() {
  const href = useChainHref();
  const m = useT();
  return (
    <AppShell>
      <EmptyState glyph="?" title={m.errorPage.notFoundTitle} body={m.errorPage.notFoundBody} action={<ButtonLink href={href("/markets")}>{m.errorPage.home}</ButtonLink>} />
    </AppShell>
  );
}
