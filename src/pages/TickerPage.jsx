import TradingSkeleton from "../components/TradingSkeleton";
import { fetchData } from "../data";
import React, { useEffect, useMemo, useState } from "react";
import FilterBar, { applyFilters, defaultFilters } from "../components/FilterBar";
import { monthName, tradesByMonth } from "../components/TradeActivityChart";
import TradePriceChart from "../components/TradePriceChart";
import TickerLobbying from "../components/TickerLobbying";
import { downloadCsv } from "../csv";
import { ChartCard, DataTable } from "../kit";
import { FilerAvatar } from "../components/TablePrimitives";
import TradesTable from "../TradesTable";
import { bestAssetNameByTicker, Card, ExtLink, fmtInt, fmtUSD, HOUSE_FILINGS, Link, OGE_FILINGS, RowLink, SectionHeader, SENATE_FILINGS } from "../ui";

export default function TickerPage({ symbol, filersById, initialData = null }) {
  const [data, setData] = useState(initialData);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(defaultFilters);

  useEffect(() => {
    if (initialData) return;
    const controller = new AbortController();
    fetchData(`${import.meta.env.BASE_URL}data/ticker/${encodeURIComponent(symbol)}.json`, { signal: controller.signal })
      .then(setData)
      .catch((cause) => {
        if (controller.signal.aborted) return;
        console.error("Failed to load ticker data", cause);
        setError(cause);
      });
    return () => controller.abort();
  }, [symbol, initialData]);

  const trades = data?.trades ?? [];
  const ticker = data?.ticker ?? symbol;
  const price = data?.price ?? null;
  const fullName = useMemo(() => bestAssetNameByTicker(trades).get(ticker) ?? null, [trades, ticker]);
  // The chart's table: buys and sells per month, with the last weekly close of that month.
  const byMonth = useMemo(() => {
    const close = new Map();
    for (const [d, c] of data?.history ?? []) close.set(d.slice(0, 7), c);
    return tradesByMonth(trades).map((m) => ({ ...m, close: close.get(m.month) ?? null }));
  }, [trades, data?.history]);

  const stats = useMemo(() => {
    let buys = 0,
      sells = 0,
      late = 0,
      vol = 0,
      excessSum = 0,
      excessCount = 0;
    const byFiler = new Map();
    for (const t of trades) {
      const tt = (t.transaction_type || "").toLowerCase();
      const isBuy = tt.includes("urchase") || tt === "p";
      const isSell = tt.includes("ale") || tt === "s";
      if (isBuy) buys++;
      else if (isSell) sells++;
      if (t.is_late) late++;
      vol += t.est_value ?? 0;
      if (isBuy && t.excess_since != null) {
        excessSum += t.excess_since;
        excessCount++;
      }
      if (!byFiler.has(t.filer_id))
        byFiler.set(t.filer_id, {
          id: t.filer_id,
          name: t.filer_name,
          chamber: t.chamber,
          branch: t.branch,
          party: t.party,
          count: 0,
          buys: 0,
          sells: 0,
          vol: 0,
        });
      const f = byFiler.get(t.filer_id);
      f.count++;
      if (isBuy) f.buys++;
      else if (isSell) f.sells++;
      f.vol += t.est_value ?? 0;
    }
    const avgExcess = excessCount > 0 ? excessSum / excessCount : null;
    const topFilers = [...byFiler.values()].sort((a, b) => b.count - a.count).slice(0, 12);
    return {
      buys,
      sells,
      late,
      vol,
      count: trades.length,
      filerCount: byFiler.size,
      memberCount: [...byFiler.values()].filter((f) => f.branch !== "executive").length,
      topFilers,
      avgExcess,
      scored: excessCount,
    };
  }, [trades]);

  const filtered = useMemo(() => applyFilters(trades, filters), [trades, filters]);

  if (error) {
    return <div role="alert" className="dk-container py-8">
      <p className="govuk-body">Failed to load trades for {symbol}.</p>
      <button type="button" className="govuk-button" onClick={() => window.location.reload()}>Reload page</button>
      <Link to="/tickers">Browse all tickers</Link>
    </div>;
  }

  if (!data) {
    return <TradingSkeleton label={`Loading trades for ${symbol}…`} />;
  }

  return (
    <main className="dk-container page-main">
      <nav className="govuk-breadcrumbs mb-6" aria-label="Breadcrumb" style={{ marginTop: 0 }}>
        <ol className="govuk-breadcrumbs__list">
          <li className="govuk-breadcrumbs__list-item">
            <Link to="/" className="govuk-breadcrumbs__link">
              Overview
            </Link>
          </li>
          <li className="govuk-breadcrumbs__list-item">
            <Link to="/tickers" className="govuk-breadcrumbs__link">
              Stocks
            </Link>
          </li>
          <li className="govuk-breadcrumbs__list-item" aria-current="page">
            {ticker}
          </li>
        </ol>
      </nav>

      <div className="flex items-start justify-between flex-wrap gap-4 mb-10">
        <div className="min-w-0">
          <h1 className="dk-h1" style={{ marginBottom: 5 }}>
            {ticker}
          </h1>
          {fullName && (
            <p className="govuk-hint" style={{ marginBottom: 5 }} title={fullName}>
              {fullName}
            </p>
          )}
          <p className="govuk-body-s" style={{ color: "#505a5f", marginBottom: 0 }}>
            <strong style={{ color: "#0b0c0c" }}>{fmtInt(stats.memberCount)}</strong> {stats.memberCount === 1 ? "member" : "members"} of Congress
            {stats.filerCount > stats.memberCount && <> and <strong style={{ color: "#0b0c0c" }}>{fmtInt(stats.filerCount - stats.memberCount)}</strong> {stats.filerCount - stats.memberCount === 1 ? "official" : "officials"}</>} disclosed{" "}
            <strong style={{ color: "#0b0c0c" }}>{fmtInt(stats.count)}</strong> {stats.count === 1 ? "trade" : "trades"} in {ticker}
            <a
              href={`https://finance.yahoo.com/quote/${encodeURIComponent(ticker)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="govuk-link ml-2"
              title={`Open ${ticker} on Yahoo Finance`}
            >
              Yahoo Finance ↗
            </a>
          </p>
        </div>
        {price && <PriceTicker price={price} />}
      </div>

      <dl className="govuk-summary-list mb-8" style={{ maxWidth: 640 }}>
        <div className="govuk-summary-list__row">
          <dt className="govuk-summary-list__key">Trades</dt>
          <dd className="govuk-summary-list__value tabular-nums">{fmtInt(stats.count)}</dd>
        </div>
        <div className="govuk-summary-list__row">
          <dt className="govuk-summary-list__key">Buys</dt>
          <dd className="govuk-summary-list__value tabular-nums" style={{ color: "#0f7a52" }}>
            {fmtInt(stats.buys)}
          </dd>
        </div>
        <div className="govuk-summary-list__row">
          <dt className="govuk-summary-list__key">Sells</dt>
          <dd className="govuk-summary-list__value tabular-nums" style={{ color: "#ca3535" }}>
            {fmtInt(stats.sells)}
          </dd>
        </div>
        <div className="govuk-summary-list__row">
          <dt className="govuk-summary-list__key">Est. volume</dt>
          <dd className="govuk-summary-list__value tabular-nums">{fmtUSD(stats.vol)}</dd>
        </div>
        <div className="govuk-summary-list__row">
          <dt className="govuk-summary-list__key">Reported late</dt>
          <dd className="govuk-summary-list__value tabular-nums">{fmtInt(stats.late)}</dd>
        </div>
        {stats.avgExcess != null && (
          <div className="govuk-summary-list__row">
            <dt className="govuk-summary-list__key">Average buy against the S&P 500</dt>
            <dd className="govuk-summary-list__value tabular-nums">
              <span style={{ color: stats.avgExcess >= 0 ? "#0f7a52" : "#ca3535" }}>
                {stats.avgExcess >= 0 ? "+" : ""}
                {stats.avgExcess.toFixed(0)}%
              </span>
              <span className="govuk-hint" style={{ marginBottom: 0, display: "block" }}>
                {fmtInt(stats.scored)} share purchases, from the trade date to today
              </span>
            </dd>
          </div>
        )}
      </dl>

      <ChartCard
        id="timeline-title"
        title="Trades and price"
        description={`Disclosed ${ticker} trades by members of Congress and officials on the stock's price. Tap or hover for names.`}
        tabs={[
          { label: "Chart", content: <TradePriceChart trades={trades} history={data?.history ?? []} /> },
          {
            label: "Tabular data",
            short: "Tabular",
            scroll: true,
            content: (
              <DataTable
                rows={byMonth}
                rowKey={(m) => m.month}
                columns={[
                  { key: "month", header: "Month", render: (m) => monthName(m.month) },
                  { key: "buys", header: "Buys", align: "right", render: (m) => fmtInt(m.buys) },
                  { key: "sells", header: "Sells", align: "right", render: (m) => fmtInt(m.sells) },
                  { key: "close", header: "Close", align: "right", render: (m) => (m.close != null ? `$${m.close.toFixed(2)}` : "–") },
                ]}
              />
            ),
          },
          {
            label: "Download",
            content: (
              <>
                <p className="govuk-body">Buys and sells of {ticker} per month as a CSV, with the month&apos;s last weekly close.</p>
                <button type="button" className="govuk-button govuk-button--secondary" onClick={() => downloadCsv(`${ticker}-trades-by-month.csv`, ["month", "buys", "sells", "close"], byMonth.map((m) => [m.month, m.buys, m.sells, m.close ?? ""]))}>
                  Download CSV
                </button>
              </>
            ),
          },
        ]}
        footer={<p>Source: <ExtLink href={HOUSE_FILINGS}>House</ExtLink>, <ExtLink href={SENATE_FILINGS}>Senate</ExtLink> and <ExtLink href={OGE_FILINGS}>OGE</ExtLink> disclosure filings; prices from <ExtLink href={`https://finance.yahoo.com/quote/${encodeURIComponent(ticker)}`}>Yahoo Finance</ExtLink>.</p>}
      />

      <div className="mb-10">
        <SectionHeader title="Most active traders" subtitle={`By number of ${ticker} trades, with the estimated amount.`} />
        <div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" style={{ gap: 10 }}>
            {stats.topFilers.map((f) => {
              const lookup = filersById?.get?.(f.id) ?? { full_name: f.name, chamber: f.chamber, branch: f.branch };
              return (
                <RowLink
                  key={f.id}
                  to={`/filer/${f.id}`}
                  className="px-3 py-[8px] flex items-center gap-2.5 hover:bg-[#f3f2f1] text-left min-w-0 text-[#0b0c0c] no-underline border border-[#b1b4b6] bg-white"
                >
                  <FilerAvatar filer={lookup} size={28} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[16px] font-medium text-[#0b0c0c] truncate">{f.name}</div>
                    <div className="text-[16px] text-[#505a5f] tabular-nums whitespace-nowrap mt-[1px]">
                      {f.count} · {fmtUSD(f.vol)}
                    </div>
                  </div>
                </RowLink>
              );
            })}
          </div>
        </div>
      </div>

      <TickerLobbying ticker={ticker} lobbying={data?.lobbying} />

      <SectionHeader title="All trades" subtitle={`${fmtInt(filtered.length)} of ${fmtInt(trades.length)}`} />
      <div className="mb-4">
        <FilterBar filters={filters} setFilters={setFilters} trades={trades} />
      </div>
      <TradesTable trades={filtered} tall filersById={filersById} />
    </main>
  );
}

function PriceTicker({ price }) {
  const last = price.latest?.close ?? null;
  const prev = price.previous?.close ?? null;
  const change = last != null && prev != null ? ((last - prev) / prev) * 100 : null;
  const tone = change == null ? "#505a5f" : change >= 0 ? "#0f7a52" : "#ca3535";
  return (
    <div className="text-right">
      <div className="text-[16px] text-[#505a5f]">
        Last close <span className="tabular-nums">{price.latest?.date ?? "–"}</span>
      </div>
      <div className="flex items-baseline gap-2 justify-end">
        <span className="text-[24px] font-bold tabular-nums text-[#0b0c0c]">
          ${last != null ? last.toFixed(2) : "–"}
        </span>
        <span className="text-[16px] font-bold tabular-nums" style={{ color: tone }}>
          {change == null ? "" : `${change >= 0 ? "+" : ""}${change.toFixed(2)}%`}
        </span>
      </div>
    </div>
  );
}
