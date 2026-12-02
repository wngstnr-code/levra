import { sql } from "drizzle-orm";
import type { Db } from "./client";

export type EventPosition = { user: string; marketId: string; collateral: bigint; borrowShares: bigint };

/**
 * Morpho positions rebuilt from `morpho_events`: collateral in base units and borrow shares, per user and market.
 * Matches `Morpho.position()` when the events are complete from the market's creation.
 */
export async function morphoPositions(db: Db, chainId: number, filter: { user?: string; marketId?: string } = {}): Promise<EventPosition[]> {
  const rows = (await db.execute(sql`
    select "user", market_id,
      sum(case name
        when 'SupplyCollateral' then (args->>'assets')::numeric
        when 'WithdrawCollateral' then -(args->>'assets')::numeric
        when 'Liquidate' then -(args->>'seizedAssets')::numeric
        else 0 end)::text as collateral,
      sum(case name
        when 'Borrow' then (args->>'shares')::numeric
        when 'Repay' then -(args->>'shares')::numeric
        when 'Liquidate' then -((args->>'repaidShares')::numeric + (args->>'badDebtShares')::numeric)
        else 0 end)::text as borrow_shares
    from morpho_events
    where chain_id = ${chainId}
      and (${filter.user ?? null}::text is null or "user" = ${filter.user?.toLowerCase() ?? null})
      and (${filter.marketId ?? null}::text is null or market_id = ${filter.marketId?.toLowerCase() ?? null})
    group by "user", market_id
  `)) as unknown as { user: string; market_id: string; collateral: string; borrow_shares: string }[];
  return rows
    .map((r) => ({ user: r.user, marketId: r.market_id, collateral: BigInt(r.collateral), borrowShares: BigInt(r.borrow_shares) }))
    .filter((p) => p.collateral !== 0n || p.borrowShares !== 0n);
}

/**
 * The sync cursor of the router events (BE-100). With previous routers it gets a new name for each router added, so the
 * indexer reads every router again from the deployment block and the new router's early events are not missed.
 */
export function routerCursor(deployment: { previousRouters?: readonly string[] }): string {
  const previous = deployment.previousRouters?.length ?? 0;
  return previous === 0 ? "router_events" : `router_events:${previous + 1}`;
}

/**
 * Users and markets whose latest `ProtectionSet` on `router` switched protection on (BE-31). Opt-in does not move to a
 * new router (03 section 6), so events of a previous router never count. Rows without a router (indexed before BE-100)
 * count only while the deployment has no previous router, since they all come from it. The chain has the final word.
 */
export async function protectedPositions(db: Db, chainId: number, router: { address: string; hasPrevious: boolean }): Promise<{ user: string; marketId: string }[]> {
  const address = router.address.toLowerCase();
  const rows = (await db.execute(sql`
    select "user", market_id from (
      select distinct on ("user", market_id) "user", market_id, (args->>'enabled')::boolean as enabled
      from router_events
      where chain_id = ${chainId} and name = 'ProtectionSet'
        and (router = ${address} or (router is null and ${!router.hasPrevious}))
      order by "user", market_id, block_number desc, log_index desc
    ) latest where enabled
  `)) as unknown as { user: string; market_id: string }[];
  return rows.map((r) => ({ user: r.user, marketId: r.market_id }));
}

/**
 * When the oracle goes `CLOSED` and comes back, learned from `oracle_updates` (BE-30). Only fully observed stretches of
 * at least `minHours` count (weekends and holidays). The close is the first `CLOSED` write that starts the stretch,
 * including the Friday flips back to `POST_MARKET` (04), and the open is the first write after it.
 * Times are returned as unix seconds; the calendar turns them into offsets. Empty until a weekend is in the data.
 */
export async function observedClosedStretches(db: Db, chainId: number, minHours = 40): Promise<{ symbol: string; firstClosedAt: number; reopenedAt: number }[]> {
  const rows = (await db.execute(sql`
    with t as (
      select symbol, session, block_time,
        lag(session) over (partition by symbol order by block_number, log_index) as prev
      from oracle_updates
      where chain_id = ${chainId}
    ),
    changes as (select symbol, session, prev, block_time from t where prev is not null and prev <> session),
    stretches as (
      select c.symbol, c.block_time as closed_at,
        (select min(o.block_time) from changes o where o.symbol = c.symbol and o.prev = 'CLOSED' and o.block_time > c.block_time) as reopened_at
      from changes c where c.session = 'CLOSED'
    ),
    long_ones as (
      select symbol, closed_at, reopened_at from stretches
      where reopened_at is not null and reopened_at - closed_at >= make_interval(hours => ${minHours})
    )
    select l.symbol,
      extract(epoch from (
        select min(u.block_time) from oracle_updates u
        where u.chain_id = ${chainId} and u.symbol = l.symbol and u.session = 'CLOSED' and u.block_time <= l.closed_at and u.block_time >= l.closed_at - interval '2 hours'
      ))::bigint as first_closed,
      extract(epoch from l.reopened_at)::bigint as reopened
    from long_ones l order by l.closed_at
  `)) as unknown as { symbol: string; first_closed: string; reopened: string }[];
  return rows.map((r) => ({ symbol: r.symbol, firstClosedAt: Number(r.first_closed), reopenedAt: Number(r.reopened) }));
}

/** The latest full depth run (buy and sell rows) for one stock (BE-23). */
export async function latestDepthRun(db: Db, chainId: number, symbol: string) {
  const rows = (await db.execute(sql`
    select kind, size_usd_raw::text as size, price_impact_bps as impact, deviation_bps as deviation, extract(epoch from measured_at)::bigint as at
    from dex_quotes
    where chain_id = ${chainId} and symbol = ${symbol} and kind in ('buy', 'sell') and error is null
      and run_id = (select run_id from dex_quotes where chain_id = ${chainId} and symbol = ${symbol} and kind = 'buy' order by measured_at desc limit 1)
    order by kind, size_usd_raw
  `)) as unknown as { kind: "buy" | "sell"; size: string; impact: number | null; deviation: number | null; at: string }[];
  return rows
    .filter((r) => r.impact !== null && r.deviation !== null)
    .map((r) => ({ direction: r.kind, sizeUsdRaw: r.size, priceImpactBps: r.impact!, deviationBps: r.deviation!, measuredAt: Number(r.at) }));
}

/**
 * DEX mid against the oracle, oldest first, since `sinceSeconds` ago (BE-23). Keeps the last measurement in each
 * `bucketSeconds` window, so a long range stays small.
 */
export async function deviationHistory(db: Db, chainId: number, symbol: string, sinceSeconds: number, bucketSeconds = 1) {
  const rows = (await db.execute(sql`
    select at, oracle, mid, deviation from (
      select distinct on (bucket) at, oracle, mid, deviation from (
        select floor(extract(epoch from measured_at) / ${bucketSeconds}) as bucket, measured_at,
          extract(epoch from measured_at)::bigint as at, oracle_price_e8::text as oracle, mid_price_e8::text as mid, deviation_bps as deviation
        from dex_quotes
        where chain_id = ${chainId} and symbol = ${symbol} and kind = 'mid' and error is null and mid_price_e8 is not null and deviation_bps is not null
          and measured_at >= now() - make_interval(secs => ${sinceSeconds})
      ) q order by bucket, measured_at desc
    ) b order by at
  `)) as unknown as { at: string; oracle: string; mid: string; deviation: number }[];
  return rows.map((r) => ({ timestamp: Number(r.at), oraclePriceE8: r.oracle, dexMidPriceE8: r.mid, deviationBps: r.deviation }));
}

/**
 * Oracle price of a stock at every multiple of `bucketSeconds` from `fromSeconds` to `toSeconds` (unix, both aligned),
 * oldest first: the last `PriceUpdated` write at or before each time, so the price is carried forward while the
 * oracle does not write, as the oracle itself does (BE-24). Times before the first recorded write are left out.
 * `source` keeps the rows of one oracle (`price_id`), for a symbol two oracles price (Monad QQQ, D-121).
 */
export async function oraclePriceSeries(db: Db, chainId: number, symbol: string, fromSeconds: number, toSeconds: number, bucketSeconds: number, source?: string) {
  if (toSeconds < fromSeconds) return [];
  const rows = (await db.execute(sql`
    select extract(epoch from t)::bigint as at, p.price
    from generate_series(to_timestamp(${fromSeconds}::bigint), to_timestamp(${toSeconds}::bigint), make_interval(secs => ${bucketSeconds})) as t
    cross join lateral (
      select price_e8::text as price from oracle_updates
      where chain_id = ${chainId} and symbol = ${symbol} and block_time <= t${onlySource(source)}
      order by block_time desc, block_number desc nulls last, log_index desc nulls last, round_id desc
      limit 1
    ) p
    order by t
  `)) as unknown as { at: string; price: string }[];
  return rows.map((r) => ({ timestamp: Number(r.at), oraclePriceE8: r.price }));
}

function onlySource(source?: string) {
  return source ? sql` and lower(price_id) = ${source.toLowerCase()}` : sql``;
}

/** The most recent recorded oracle price of a stock and the block time of its write, or null when none is recorded. */
export async function latestOraclePrice(db: Db, chainId: number, symbol: string, source?: string) {
  const rows = (await db.execute(sql`
    select extract(epoch from block_time)::bigint as at, price_e8::text as price from oracle_updates
    where chain_id = ${chainId} and symbol = ${symbol}${onlySource(source)}
    order by block_time desc, block_number desc nulls last, log_index desc nulls last, round_id desc
    limit 1
  `)) as unknown as { at: string; price: string }[];
  const row = rows[0];
  return row ? { timestamp: Number(row.at), oraclePriceE8: row.price } : null;
}

/** Rate snapshots of some markets, oldest first, since `sinceSeconds` ago, the last one per market in each `bucketSeconds` window (BE-23). */
export async function rateHistory(db: Db, chainId: number, marketIds: string[], sinceSeconds: number, bucketSeconds = 1) {
  if (marketIds.length === 0) return [];
  const ids = marketIds.map((m) => m.toLowerCase());
  const rows = (await db.execute(sql`
    select market_id, at, borrow, supply, util from (
      select distinct on (market_id, bucket) market_id, at, borrow, supply, util from (
        select floor(extract(epoch from measured_at) / ${bucketSeconds}) as bucket, measured_at,
          market_id, extract(epoch from measured_at)::bigint as at, borrow_apy_wad::text as borrow, supply_apy_wad::text as supply, utilization_wad::text as util
        from market_rates
        where chain_id = ${chainId} and market_id in (${sql.join(ids.map((id) => sql`${id}`), sql`, `)})
          and measured_at >= now() - make_interval(secs => ${sinceSeconds})
      ) q order by market_id, bucket, measured_at desc
    ) b order by at, market_id
  `)) as unknown as { market_id: string; at: string; borrow: string; supply: string; util: string }[];
  return rows.map((r) => ({ marketId: r.market_id, timestamp: Number(r.at), borrowApyWad: r.borrow, supplyApyWad: r.supply, utilizationWad: r.util }));
}

/**
 * The stock a monitor gate key is about (BE-75), or null when it covers the whole chain. Keys from
 * `apps/keeper/src/monitor/gates.ts`: `gate:b20-paused:NVDA`, `gate:oracle-paused:NVDA`, `gate:xstock-paused:NVDA` and
 * `gate:xstock-paused:NVDAx` (the underlying) name one stock; a blocked account, USDC or a transfer policy covers all.
 */
export function gateSymbol(key: string): string | null {
  const m = /^gate:(?:b20-paused|oracle-paused|xstock-paused):([A-Z0-9.]+?)x?$/.exec(key);
  return m ? m[1]! : null;
}

/**
 * Issuer controls the team monitor sees blocking now (BE-75): its active `gate:` rows, without the "could not be read"
 * ones. A row stays as the monitor last wrote it, so this is only as current as the monitor's heartbeat. `since` is when
 * the block started (unix seconds), so a block that is lifted and comes back counts as a new one.
 */
export async function activeGates(db: Db, chainId: number): Promise<{ key: string; symbol: string | null; message: string; since: number }[]> {
  const rows = (await db.execute(sql`
    select key, coalesce(message, key) as message, coalesce(extract(epoch from since), 0)::bigint::text as since from monitor_state
    where chain_id = ${chainId} and active and key like 'gate:%' and key not like '%:unread'
    order by key
  `)) as unknown as { key: string; message: string; since: string }[];
  return rows.map((r) => ({ key: r.key, symbol: gateSymbol(r.key), message: r.message, since: Number(r.since) }));
}

/** Latest DEX mid price (8 decimals) per stock symbol from the depth keeper, when not older than `maxAgeSeconds`. */
export async function latestDexMids(db: Db, chainId: number, maxAgeSeconds: number): Promise<Map<string, bigint>> {
  const rows = (await db.execute(sql`
    select distinct on (symbol) symbol, mid_price_e8::text as mid
    from dex_quotes
    where chain_id = ${chainId} and kind = 'mid' and error is null and mid_price_e8 is not null
      and measured_at >= now() - make_interval(secs => ${maxAgeSeconds})
    order by symbol, measured_at desc
  `)) as unknown as { symbol: string; mid: string }[];
  return new Map(rows.map((r) => [r.symbol, BigInt(r.mid)]));
}

/** Stock amount × price E8 of router trades in one market, summed over a time window. */
export type TradeNotional = { collateralTimesPrice: bigint; debtTimesPrice: bigint };
export type MarketTrades = { marketId: string; trades: number; total: TradeNotional; last7d: TradeNotional; last24h: TradeNotional };

/**
 * Router trades per market (BE-79): `PositionOpened` and `PositionReduced`, with `collateralDelta` and `debtDelta` each
 * times the trade's `execPriceE8`. The caller picks the stock side (collateral on a long, debt on a short) and scales it.
 */
export async function marketTrades(db: Db, chainId: number, nowSeconds: number): Promise<MarketTrades[]> {
  const rows = (await db.execute(sql`
    with t as (
      select market_id, block_time,
        (args->>'collateralDelta')::numeric * (args->>'execPriceE8')::numeric as c,
        (args->>'debtDelta')::numeric * (args->>'execPriceE8')::numeric as d
      from router_events
      where chain_id = ${chainId} and name in ('PositionOpened', 'PositionReduced')
    )
    select market_id, count(*)::int as trades,
      sum(c)::text as c_all, sum(d)::text as d_all,
      coalesce(sum(c) filter (where block_time >= to_timestamp(${nowSeconds - 7 * 86_400})), 0)::text as c_7d,
      coalesce(sum(d) filter (where block_time >= to_timestamp(${nowSeconds - 7 * 86_400})), 0)::text as d_7d,
      coalesce(sum(c) filter (where block_time >= to_timestamp(${nowSeconds - 86_400})), 0)::text as c_1d,
      coalesce(sum(d) filter (where block_time >= to_timestamp(${nowSeconds - 86_400})), 0)::text as d_1d
    from t
    group by market_id
  `)) as unknown as ({ market_id: string; trades: number } & Record<"c_all" | "d_all" | "c_7d" | "d_7d" | "c_1d" | "d_1d", string>)[];
  const notional = (c: string, d: string): TradeNotional => ({ collateralTimesPrice: BigInt(c), debtTimesPrice: BigInt(d) });
  return rows.map((r) => ({
    marketId: r.market_id,
    trades: r.trades,
    total: notional(r.c_all, r.d_all),
    last7d: notional(r.c_7d, r.d_7d),
    last24h: notional(r.c_1d, r.d_1d),
  }));
}

/**
 * Wallet counts (BE-79). Traders opened a position through the router; lenders deposited in the USDC vault or supplied
 * to one of our Morpho markets. `excluded` (the vault itself, which supplies the long markets) is not counted.
 */
export async function walletCounts(db: Db, chainId: number, excluded: readonly string[]): Promise<{ total: number; traders: number; lenders: number }> {
  const skip = excluded.map((a) => a.toLowerCase()).join(",");
  const rows = (await db.execute(sql`
    with traders as (
      select distinct "user" from router_events where chain_id = ${chainId} and name = 'PositionOpened'
    ), lenders as (
      select "user" from vault_events where chain_id = ${chainId} and name = 'Deposit'
      union
      select "user" from morpho_events where chain_id = ${chainId} and name = 'Supply'
    ), counted_lenders as (
      select "user" from lenders where not ("user" = any(string_to_array(${skip}::text, ',')))
    )
    select (select count(*) from traders)::int as traders,
      (select count(*) from counted_lenders)::int as lenders,
      (select count(*) from (select "user" from traders union select "user" from counted_lenders) u)::int as total
  `)) as unknown as { traders: number; lenders: number; total: number }[];
  const r = rows[0]!;
  return { total: r.total, traders: r.traders, lenders: r.lenders };
}
