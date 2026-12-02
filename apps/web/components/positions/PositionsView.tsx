"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { erc20Abi } from "viem";
import { useBalance, useReadContract } from "wagmi";
import { apiConfigured, queryKeys, useAccountData, useMarkets } from "@/lib/api/hooks";
import { cn } from "@/lib/cn";
import { describeError } from "@/lib/contractErrors";
import { useT } from "@/lib/i18n";
import { formatToken, formatUsd, formatUsdSigned } from "@/lib/units";
import { useProtection } from "@/lib/useProtection";
import { useRouterUpgrade } from "@/lib/useRouterUpgrade";
import { fractionFromParam } from "@/lib/prepared";
import { NoticeRow } from "../ui/NoticeRow";
import { PreCloseCard } from "../protection/PreCloseCard";
import { ProtectionToggle } from "../protection/ProtectionToggle";
import { Banner } from "../ui/Banner";
import { useSignIn } from "../SignIn";
import { Button, ButtonLink } from "../ui/Button";
import { Card } from "../ui/Card";
import { ChangePill } from "../ui/ChangePill";
import { EmptyState } from "../ui/EmptyState";
import { Money } from "../ui/Money";
import { Skeleton } from "../ui/Skeleton";
import { StatBox } from "../ui/StatBox";
import { HistoryList } from "./HistoryList";
import { ManageSheet } from "./ManageSheet";
import { PositionCard, type ManageTab } from "./PositionCard";
import { useChain, useChainHref } from "@/lib/useChain";
import { stockOn } from "@/lib/chains";
import { useUserAddress } from "@/lib/useUserAddress";

const MANAGE_TABS: ManageTab[] = ["add", "remove", "repay", "reduce", "close"];

export function PositionsView() {
  const chain = useChain();
  const href = useChainHref();
  const m = useT();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const tab = search.get("tab") === "history" ? "history" : "open";
  const address = useUserAddress();
  const signIn = useSignIn();
  const account = useAccountData(address);
  const agentId = search.get("agent");
  const [manage, setManage] = useState<{ marketId: string; tab: ManageTab } | null>(() => {
    const marketId = search.get("manage");
    const action = search.get("action") as ManageTab | null;
    return marketId && action && MANAGE_TABS.includes(action) ? { marketId, tab: action } : null;
  });
  const usdc = useReadContract({ address: chain.usdc.address, abi: erc20Abi, functionName: "balanceOf", args: address ? [address] : undefined, chainId: chain.id, query: { enabled: !!address } });
  const mon = useBalance({ address, chainId: chain.id, query: { enabled: !!address } });
  const managed = account.data?.positions.find((p) => p.marketId === manage?.marketId) ?? null;
  const protection = useProtection(address);
  const upgrade = useRouterUpgrade(address);
  const markets = useMarkets();
  const openSoft = (marketId: string) => markets.data?.markets.find((x) => x.marketId === marketId)?.softLtvOpenWad;

  /** Only the sheet the link asked for gets its prefill; closing it drops the link's parameters. */
  const fromLink = !!manage && manage.marketId === search.get("manage");
  const closeManage = () => {
    setManage(null);
    if (search.get("manage")) router.replace(tab === "history" ? `${pathname}?tab=history` : pathname, { scroll: false });
  };

  const header = (
    <div className="flex flex-wrap items-center gap-4 pt-2 pb-4">
      <h1 className="text-display flex-1 text-[40px] leading-tight font-semibold">{m.positions.title}</h1>
      <div role="tablist" className="flex gap-1 rounded-full bg-surface-1 p-[5px]">
        {(["open", "history"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => router.replace(t === "open" ? pathname : `${pathname}?tab=history`, { scroll: false })}
            className={cn("rounded-full px-[18px] py-[9px] text-sm font-medium transition-colors", tab === t ? "bg-surface-3 text-fg" : "text-fg-2 hover:text-fg")}
          >
            {t === "open" ? m.positions.open : m.positions.history}
          </button>
        ))}
      </div>
    </div>
  );

  if (!address) {
    return (
      <div className="space-y-4">
        {header}
        <EmptyState glyph="◎" tone="lime" title={m.positions.connectTitle} body={m.positions.connectBody} action={signIn && <Button onClick={signIn}>{m.wallet.signIn}</Button>} />
      </div>
    );
  }

  if (tab === "history") {
    return (
      <div className="space-y-4">
        {header}
        {apiConfigured ? <HistoryList address={address} /> : <EmptyState glyph="!" title={m.status.offlineTitle} body={m.positions.offline} />}
      </div>
    );
  }

  const totals = account.data?.totals;
  const pnl = totals ? BigInt(totals.unrealizedPnlUsdRaw) : 0n;
  const positions = account.data?.positions ?? [];
  const over = positions.filter((p) => p.overSoftLimit);

  return (
    <div className="space-y-4">
      {header}
      {upgrade.protectionToRestore.length > 0 && (
        <NoticeRow notice={{ icon: "weekendGuard", blocks: false, title: m.upgrade.protectionTitle, body: m.upgrade.protectionBody(upgrade.protectionToRestore.map((x) => x.symbol).join(", ")) }} />
      )}
      <div className="grid gap-4 lg:grid-cols-[1fr_420px]">
        <Card className="flex flex-col gap-5 p-8">
          <p className="label-caps">{m.positions.totalEquity}</p>
          <div className="flex flex-wrap items-center gap-4">
            {totals ? <Money value={formatUsd(totals.equityUsdRaw)} className="text-display text-[56px] leading-none font-bold sm:text-[64px]" /> : apiConfigured && !account.isError ? <Skeleton className="h-16 w-64" /> : <span className="text-display text-[56px] leading-none font-bold text-fg-3">{"\u2014"}</span>}
            {totals && pnl !== 0n && <ChangePill direction={pnl > 0n ? "up" : "down"}>{formatUsdSigned(pnl)}</ChangePill>}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatBox label={m.positions.debt} value={totals ? formatUsd(totals.debtUsdRaw) : "—"} />
            <StatBox label={m.positions.unrealized} value={totals ? formatUsdSigned(pnl) : "—"} />
            <StatBox label={m.positions.wallet} value={usdc.data !== undefined ? `${formatToken(usdc.data, chain.usdc.decimals, 2)} USDC` : "—"} />
            <StatBox label={m.positions.gas} value={mon.data ? `${formatToken(mon.data.value, mon.data.decimals, 2)} ${chain.nativeSymbol}` : "—"} />
          </div>
        </Card>
        <PreCloseCard overCount={over.length} onReview={over[0] ? () => setManage({ marketId: over[0]!.marketId, tab: "add" }) : null} />
      </div>
      {over.map((p) => (
        <Banner
          key={p.marketId}
          tone="caution"
          title={m.preClose.bannerTitle}
          action={
            <span className="flex shrink-0 gap-2">
              <Button size="sm" variant="secondary" onClick={() => setManage({ marketId: p.marketId, tab: "add" })}>
                {m.positions.addCollateral}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setManage({ marketId: p.marketId, tab: "reduce" })}>
                {m.positions.reduce}
              </Button>
            </span>
          }
        >
          {m.preClose.bannerBody(`${stockOn(chain, p.symbol, p.marketId)?.tokenSymbol ?? p.symbol} ${p.side === "long" ? m.trade.long : m.trade.short}`)}
        </Banner>
      ))}

      {!apiConfigured ? (
        <EmptyState glyph="!" title={m.status.offlineTitle} body={m.positions.offline} />
      ) : account.isPending ? (
        <Skeleton className="h-80 w-full rounded-card" />
      ) : account.isError ? (
        <EmptyState glyph="!" tone="down" title={m.common.notAvailable} body={`${describeError(account.error, m)} ${m.positions.loadError}`} action={<Button variant="secondary" onClick={() => account.refetch()}>{m.common.tryAgain}</Button>} />
      ) : positions.length === 0 ? (
        <EmptyState glyph="+" title={m.positions.noneTitle} body={m.positions.noneBody} action={<ButtonLink href={href("/markets")} variant="secondary">{m.positions.goMarkets}</ButtonLink>} />
      ) : (
        positions.map((p) => (
          <PositionCard
            key={p.marketId}
            p={p}
            onManage={(t) => setManage({ marketId: p.marketId, tab: t })}
            openSoftWad={openSoft(p.marketId)}
            protectionControl={
              <ProtectionToggle
                user={address}
                marketId={p.marketId}
                on={protection.isOn(p.marketId) ?? p.protection}
                name={`${stockOn(chain, p.symbol, p.marketId)?.tokenSymbol ?? p.symbol} ${p.side === "long" ? m.trade.long : m.trade.short}`}
                invalidate={[protection.queryKey, upgrade.queryKey, queryKeys.account(address)]}
              />
            }
          />
        ))
      )}

      {managed && manage && <ManageSheet key={`${manage.marketId}`} position={managed} tab={manage.tab} onTab={(t) => setManage({ ...manage, tab: t })} onClose={closeManage} user={address} {...(fromLink ? { agentId, initialAmountRaw: search.get("amountRaw"), initialFraction: fractionFromParam(search.get("fraction")) } : {})} />}
    </div>
  );
}
