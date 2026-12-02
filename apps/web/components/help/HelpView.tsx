"use client";

import Link from "next/link";

import { externalByChain } from "@levra/shared/addresses";
import { MCP_URL, TELEGRAM_COMMANDS } from "@/lib/agentLinks";
import { listedStocks, stockOn } from "@/lib/chains";
import { useChain, useChainHref } from "@/lib/useChain";
import { useT } from "@/lib/i18n";
import { Card } from "../ui/Card";

const tones = ["lime", "peri", "butter"] as const;

/** The public list of every address and role, kept by the contracts owner (SC-61). */
const CONTRACTS_DOC = "https://github.com/wngstnr-code/levra/blob/main/docs/public/contracts.md";

export function HelpView() {
  const m = useT();
  const h = m.help;
  const chain = useChain();
  const href = useChainHref();
  const deployment = chain.deployment;
  const explorer = chain.explorer;
  const intro = h.byChain[chain.slug];
  const anchored = chain.id === 143 ? externalByChain[143].anchoredStockOracle : null;
  const contracts: [string, string][] = [
    [h.names.router, deployment.router],
    [h.names.riskManager, deployment.riskManager],
    [h.names.lens, deployment.lens],
    ...(deployment.liquidator ? ([[h.names.liquidator, deployment.liquidator]] as [string, string][]) : []),
    ...(deployment.usdcVault ? ([[h.names.vault, deployment.usdcVault]] as [string, string][]) : []),
    ...deployment.markets.map((mk) => [h.sessionOracle(stockOn(chain, mk.symbol, mk.marketId)?.tokenSymbol ?? mk.symbol, mk.side === "long" ? m.trade.long : m.trade.short), mk.oracle] as [string, string]),
    [h.names.morpho, chain.morpho],
    ...(anchored ? ([[h.names.oracle, anchored]] as [string, string][]) : []),
    ...listedStocks(chain).flatMap((st) => ("priceFeed" in st ? ([[h.names.feed(st.tokenSymbol), st.priceFeed]] as [string, string][]) : [])),
    [h.names.usdc, chain.usdc.address],
    ...listedStocks(chain).map((st) => [st.tokenSymbol, st.token] as [string, string]),
  ];
  const sections = Object.entries(h.nav) as [keyof typeof h.nav, string][];
  const anchor: Record<keyof typeof h.nav, string> = { how: "how", risks: "risks", glossary: "glossary", faq: "faq", agents: "agents", revoke: "revoke", contracts: "contracts" };

  return (
    <div className="space-y-4">
      <div className="pt-2 pb-4">
        <h1 className="text-display text-[40px] leading-tight font-semibold">{h.title}</h1>
        <p className="mt-2 text-[15px] text-fg-2">{h.subtitle}</p>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[220px_1fr]">
        <nav aria-label={h.title} className="flex flex-wrap gap-2 lg:sticky lg:top-28 lg:flex-col lg:gap-3">
          {sections.map(([k, label]) => (
            <a key={k} href={`#${anchor[k]}`} className="rounded-full bg-surface-1 px-3.5 py-1.5 text-sm text-fg-2 hover:text-fg lg:bg-transparent lg:p-0">
              {label}
            </a>
          ))}
        </nav>
        <div className="min-w-0 space-y-4">
          <section id="how" className="scroll-mt-28 space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              {intro.pillars.map((p, i) => (
                <Card key={p.k} tone={tones[i]} className="flex flex-col gap-1.5 p-6">
                  <p className="text-xs font-semibold tracking-wide text-ink/60 uppercase">{p.k}</p>
                  <p className="text-display text-[22px] font-semibold">{p.t}</p>
                  <p className="text-[13px] text-ink/75">{p.b}</p>
                </Card>
              ))}
            </div>
            <Card>
              <h2 className="text-xl font-semibold">{h.how}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{intro.howBody}</p>
            </Card>
          </section>
          <Card id="risks" className="scroll-mt-28 space-y-3">
            <h2 className="text-xl font-semibold">{h.risks}</h2>
            <p className="text-[13px] text-caution">{h.draft}</p>
            <ul className="space-y-2.5">
              {h.riskList.map((r) => (
                <li key={r} className="flex gap-3 text-[15px]">
                  <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-caution" />
                  {r}
                </li>
              ))}
            </ul>
          </Card>
          <Card id="glossary" className="scroll-mt-28 space-y-3">
            <h2 className="text-xl font-semibold">{h.glossary}</h2>
            <dl className="grid gap-3 md:grid-cols-2">
              {h.terms.map((t) => (
                <div key={t.id} id={t.id} className="squircle scroll-mt-28 rounded-panel bg-surface-2 px-4 py-3.5 target:ring-2 target:ring-lime">
                  <dt className="text-[15px] font-semibold">{t.t}</dt>
                  <dd className="mt-1 text-sm text-fg-2">{t.b}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card id="faq" className="scroll-mt-28 space-y-2">
            <h2 className="pb-1 text-xl font-semibold">{h.faq}</h2>
            {h.faqs.map((f) => (
              <details key={f.q} className="squircle group rounded-[18px] bg-surface-2 px-4 py-3.5">
                <summary className="flex cursor-pointer list-none items-center text-[15px] font-medium">
                  {f.q}
                  <span aria-hidden className="ml-auto text-lg text-fg-2 group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="mt-2 text-sm text-fg-2">{f.a}</p>
              </details>
            ))}
          </Card>
          <Card id="agents" className="scroll-mt-28 space-y-3">
            <h2 className="text-xl font-semibold">{h.agents.title}</h2>
            <p className="text-[15px] text-fg-2">{h.agents.body}</p>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="squircle min-w-0 space-y-2 rounded-panel bg-surface-2 px-4 py-3.5">
                <h3 className="text-[15px] font-semibold">{h.agents.mcpTitle}</h3>
                <p className="text-sm text-fg-2">{h.agents.mcpBody}</p>
                <code className="block font-mono text-[13px] break-all select-all">{MCP_URL}</code>
              </div>
              <div className="squircle min-w-0 space-y-2 rounded-panel bg-surface-2 px-4 py-3.5">
                <h3 className="text-[15px] font-semibold">{h.agents.telegramTitle}</h3>
                <p className="text-sm text-fg-2">{h.agents.telegramBody}</p>
                <code className="block font-mono text-[13px] break-words">{TELEGRAM_COMMANDS.join("  ")}</code>
                <Link href={href("/settings")} className="inline-block text-sm font-medium text-lime-text">
                  {h.agents.telegramLink}
                </Link>
              </div>
            </div>
            <p className="text-[13px] text-caution">{h.agents.note}</p>
          </Card>
          <Card id="revoke" className="scroll-mt-28 space-y-2">
            <h2 className="text-xl font-semibold">{h.revoke}</h2>
            <p className="text-[15px] text-fg-2">{h.revokeBody}</p>
            <Link href="/exit" prefetch={false} className="text-sm font-medium text-lime-text">
              {h.exitGuide} ↗
            </Link>
            <p className="text-sm">
              {h.names.morpho}: <a className="break-all text-lime" href={`${explorer}/address/${chain.morpho}`} target="_blank" rel="noreferrer">{chain.morpho}</a>
            </p>
            <p className="text-sm">
              {h.names.router}: <a className="break-all text-lime" href={`${explorer}/address/${deployment.router}`} target="_blank" rel="noreferrer">{deployment.router}</a>
            </p>
          </Card>
          <Card id="contracts" className="scroll-mt-28 space-y-2">
            <h2 className="text-xl font-semibold">{h.contracts}</h2>
            <p className="pb-1 text-sm text-fg-2">{h.contractsBody}</p>
            <a className="inline-block pb-1 text-sm text-lime hover:underline" href={CONTRACTS_DOC} target="_blank" rel="noreferrer">
              {h.contractsDoc} ↗
            </a>
            <div className="divide-y divide-line">
              {contracts.map(([name, addr]) => (
                <p key={name + addr} className="flex flex-wrap gap-x-4 gap-y-1 py-2.5 text-sm">
                  <span className="text-fg-2">{name}</span>
                  <a className="ml-auto font-mono text-[13px] break-all text-fg hover:text-lime" href={`${explorer}/address/${addr}`} target="_blank" rel="noreferrer">
                    {addr}
                  </a>
                </p>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
