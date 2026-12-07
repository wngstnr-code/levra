"use client";

import { AppShell } from "@/components/AppShell";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useT } from "@/lib/i18n";
import { useChainHref } from "@/lib/useChain";
import { Providers } from "./providers";

export default function NotFound() {
  return (
    <Providers>
      <NotFoundView />
    </Providers>
  );
}

function NotFoundView() {
  const href = useChainHref();
  const m = useT();
  return (
    <AppShell>
      <EmptyState glyph="?" title={m.errorPage.notFoundTitle} body={m.errorPage.notFoundBody} action={<ButtonLink href={href("/markets")}>{m.errorPage.home}</ButtonLink>} />
    </AppShell>
  );
}
