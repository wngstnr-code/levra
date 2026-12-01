"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Address } from "viem";
import { useConfig } from "wagmi";
import { signMessage } from "wagmi/actions";
import { api, ApiRequestError } from "@/lib/api/client";
import { apiConfigured, shouldRetry } from "@/lib/api/hooks";
import { webChains } from "@/lib/chains";
import { describeError } from "@/lib/contractErrors";
import { useT } from "@/lib/i18n";
import { canSignReceiptKey, createReceiptKey, readReceipt, ReceiptKeyError, restoreReceiptKey, type ReceiptKey } from "@/lib/receipts";
import type { useAlertsAuth } from "@/lib/useAlertsAuth";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

const XLAYER_ID = 196;

function txUrl(chainId: number, hash: string): string | null {
  const explorer = webChains.find((c) => c.id === chainId)?.explorer;
  return explorer ? `${explorer}/tx/${hash}` : null;
}

/** Private trade receipts through TapeSend (D-116). The secret key lives in this component only. */
export function ReceiptsCard({ user, auth }: { user: Address; auth: ReturnType<typeof useAlertsAuth> }) {
  const m = useT();
  const r = m.receipts;
  const config = useConfig();
  const queryClient = useQueryClient();
  const [key, setKey] = useState<ReceiptKey | null>(null);
  const [step, setStep] = useState<1 | 2 | null>(null);
  const token = auth.token;
  const keyQuery = ["receiptKey", user, token];
  const registered = useQuery({ queryKey: keyQuery, queryFn: () => api("receiptKeyGet", { token: token! }), enabled: apiConfigured && !!token, retry: shouldRetry });
  const current = registered.data?.key ?? null;
  // Another tab or device may have changed the key since this one was derived.
  const unlocked = key && current && key.publicKey === current.publicKey.toLowerCase() ? key : null;
  const receipts = useQuery({ queryKey: ["receipts", user, token], queryFn: () => api("receipts", { token: token! }), enabled: apiConfigured && !!token && !!unlocked, refetchInterval: 60_000, retry: shouldRetry });

  const sign = (message: string) => signMessage(config, { account: user, message });
  const signIn = useMutation({ mutationFn: auth.signIn });
  const turnOn = useMutation({
    mutationFn: async () => {
      const created = await createReceiptKey(user, sign, setStep);
      const saved = await api("receiptKeyPut", { token: token!, body: { publicKey: created.publicKey, keyIndex: created.keyIndex } });
      return { created, saved };
    },
    onSuccess: ({ created, saved }) => {
      setKey(created);
      queryClient.setQueryData(keyQuery, saved);
    },
    onSettled: () => setStep(null),
  });
  const unlock = useMutation({ mutationFn: () => restoreReceiptKey(user, current!, sign), onSuccess: setKey });
  const turnOff = useMutation({
    mutationFn: () => api("receiptKeyDelete", { token: token! }),
    onSuccess: (saved) => {
      setKey(null);
      turnOn.reset();
      unlock.reset();
      queryClient.setQueryData(keyQuery, saved);
    },
  });

  const explain = (e: unknown) => (e instanceof ReceiptKeyError ? r.keyErrors[e.reason] : describeError(e, m));
  const error = registered.error ?? receipts.error ?? turnOff.error ?? (current ? unlock.error : turnOn.error) ?? (token ? null : signIn.error);
  const expired = error instanceof ApiRequestError && error.code === "UNAUTHORIZED";
  const allowed = canSignReceiptKey(window.location.host);

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex-1 text-xl font-semibold">{r.title}</h2>
        {current && <span className="rounded-full bg-surface-3 px-2.5 py-1 text-xs font-medium text-fg-2">{r.on}</span>}
      </div>
      <p className="text-sm text-fg-2">{r.body}</p>

      {!apiConfigured ? (
        <p className="text-sm text-fg-2">{m.settings.alertsOffline}</p>
      ) : !token ? (
        <Prompt text={r.signIn} action={m.settings.alertsSignInButton} onClick={() => signIn.mutate()} disabled={signIn.isPending} />
      ) : registered.isPending ? (
        <p className="text-sm text-fg-2">{m.common.loading}</p>
      ) : registered.isError ? null : !allowed && !unlocked ? (
        <p className="text-sm text-caution">{r.otherSite}</p>
      ) : !current ? (
        <>
          <Prompt text={r.turnOnBody} action={step ? r.signing(step) : r.turnOn} onClick={() => turnOn.mutate()} disabled={turnOn.isPending} />
          <p className="text-[13px] text-fg-3">{r.warning}</p>
        </>
      ) : !unlocked ? (
        <>
          <Prompt text={r.openBody} action={unlock.isPending ? r.opening : r.open} onClick={() => unlock.mutate()} disabled={unlock.isPending} />
          <p className="text-[13px] text-fg-3">{r.warning}</p>
        </>
      ) : receipts.isPending ? (
        <p className="text-sm text-fg-2">{m.common.loading}</p>
      ) : receipts.data?.items.length === 0 ? (
        <p className="text-sm text-fg-2">{r.empty}</p>
      ) : (
        <ul className="space-y-2">
          {receipts.data?.items.map((item) => {
            const opened = readReceipt(user, unlocked.secretKey, item);
            const closeUrl = opened?.close ? txUrl(opened.close.chainId, opened.close.txHash) : null;
            const receiptUrl = txUrl(XLAYER_ID, item.txHash);
            return (
              <li key={item.id} className="squircle space-y-1.5 rounded-panel bg-surface-2 px-4 py-3.5">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <p className="min-w-0 flex-1 text-sm font-semibold break-words">{opened?.subject ?? r.locked}</p>
                  <time dateTime={new Date(item.sentAt * 1000).toISOString()} className="text-xs text-fg-3">
                    {new Date(item.sentAt * 1000).toLocaleString()}
                  </time>
                </div>
                {opened && <p className="text-sm break-words whitespace-pre-line text-fg-2">{opened.body}</p>}
                <div className="flex flex-wrap gap-4 text-[13px] font-medium">
                  {closeUrl && <TxLink href={closeUrl} label={r.viewClose} />}
                  {receiptUrl && <TxLink href={receiptUrl} label={r.viewReceipt} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {error && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="min-w-0 flex-1 text-sm text-down">
            {explain(error)}
          </p>
          {expired && (
            <Button variant="secondary" size="sm" onClick={auth.clear}>
              {m.settings.alertsSignInAgain}
            </Button>
          )}
        </div>
      )}
      {token && current && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
          <p className="min-w-0 flex-1 text-[13px] text-fg-3">{r.offBody}</p>
          <Button variant="secondary" size="sm" onClick={() => turnOff.mutate()} disabled={turnOff.isPending}>
            {r.off}
          </Button>
        </div>
      )}
    </Card>
  );
}

function Prompt({ text, action, onClick, disabled }: { text: string; action: string; onClick: () => void; disabled: boolean }) {
  return (
    <div className="squircle flex flex-wrap items-center gap-3 rounded-panel bg-surface-2 px-4 py-3.5">
      <p className="min-w-0 flex-1 text-sm text-fg-2">{text}</p>
      <Button variant="secondary" size="sm" onClick={onClick} disabled={disabled}>
        {action}
      </Button>
    </div>
  );
}

function TxLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-fg-2 underline-offset-2 hover:text-fg hover:underline">
      {label} ↗
    </a>
  );
}
