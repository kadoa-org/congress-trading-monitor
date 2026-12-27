import Demographics from "../components/Demographics";
import React, { useMemo, useState } from "react";
import CommitteeTrades from "../components/CommitteeTrades";
import CongressGenerations from "../components/CongressGenerations";
import CongressVsMarket from "../components/CongressVsMarket";
import TradeConcentration from "../components/TradeConcentration";
import NvidiaHuang from "../components/NvidiaHuang";
import AiDonations from "../components/AiDonations";
import PacReach from "../components/PacReach";
import LobbyingScatter, { GROUPS, money, perMillion } from "../components/LobbyingScatter";
import TrumpStocks from "../components/TrumpStocks";
import TrumpTrades from "../components/TrumpTrades";
import WeeklyFlows from "../components/WeeklyFlows";
import { INSIGHTS, insightBySlug } from "../insights";
import { ChartCard, DataTable, RelatedContent } from "../kit";
import { ExtLink, fmtInt, HOUSE_FILINGS, Link, SENATE_FILINGS } from "../ui";
import moreInsights from "../more-insights.json";

// One insight on its own page, laid out as a dashboard topic: the finding and a short lede, a chart card with
// Chart / Tabular data / Download tabs and a source line, then "About the data" for method and caveats.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (s) => { const d = new Date(`${s}T00:00:00Z`); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const signed = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : "0");

function download(rows) {
  const csv = ["week_starting,purchases,sales,net,members_trading,spy_close", ...rows.map((r) => [r.week, r.buys, r.sells, r.buys - r.sells, r.members, r.spy ?? ""].join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv + "\n"], { type: "text/csv" }));
  const a = document.createElement("a"); a.href = url; a.download = "congress-weekly-trading.csv"; a.click(); URL.revokeObjectURL(url);
}

function WeeklyTrading({ flows }) {
  const last = flows.at(-1);
  const rows = [...flows].reverse();
  const columns = [
    { key: "week", header: "Week starting", render: (r) => day(r.week) },
    { key: "buys", header: "Purchases", align: "right", render: (r) => fmtInt(r.buys) },
    { key: "sells", header: "Sales", align: "right", render: (r) => fmtInt(r.sells) },
    { key: "net", header: "Net", align: "right", render: (r) => signed(r.buys - r.sells) },
    { key: "members", header: "Members trading", align: "right", render: (r) => fmtInt(r.members) },
    { key: "spy", header: "S&P 500 (SPY)", align: "right", render: (r) => (r.spy != null ? Math.round(r.spy) : "–") },
  ];
  return (
    <>
      <h1 className="dk-h1">Weekly buying and selling</h1>
      <p className="govuk-body-l">Stock purchases minus sales by members of Congress each week, with the S&amp;P 500.</p>
      <ChartCard
        id="weekly-title"
        title="Net stock purchases each week, with the S&P 500"
        date={`Up to the week starting ${day(last.week)}`}
        tabs={[
          { label: "Chart", content: <WeeklyFlows flows={flows} /> },
          { label: "Tabular data", short: "Tabular", scroll: true, content: <DataTable rows={rows} columns={columns} rowKey={(r) => r.week} /> },
          { label: "Download", content: <><p className="govuk-body">Every week since January 2025 as a CSV: purchases, sales, net, members trading and the SPY close.</p><button type="button" className="govuk-button govuk-button--secondary" onClick={() => download(flows)}>Download CSV</button></> },
        ]}
        footer={<p>Source: <ExtLink href={HOUSE_FILINGS}>House</ExtLink> and <ExtLink href={SENATE_FILINGS}>Senate</ExtLink> periodic transaction reports; SPY closing prices.</p>}
      />
      <section className="insight-about">
        <h2>About the data</h2>
        <ul>
          <li>Each week counts the purchases and sales that members of Congress reported, by the date of the trade, in weeks starting on Monday, since January 2025.</li>
          <li>Filings give value ranges, not exact amounts, so we count trades rather than dollars.</li>
          <li>Members have 45 days to disclose a trade, so recent weeks will still change.</li>
          <li>Trades by executive branch officials, including the President, are left out.</li>
          <li>The S&amp;P 500 line is the closing price of SPY, an S&amp;P 500 fund, on the last trading day of each week.</li>
        </ul>
      </section>
    </>
  );
}

function downloadLobbying(rows) {
  const csv = ["ticker,company,sector,lobbying_2025_usd,market_cap_usd,lobbying_per_1m_market_cap", ...rows.map((r) => [r.t, `"${r.n.replace(/"/g, '""')}"`, r.g, r.spend, r.mcap, perMillion(r).toFixed(2)].join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv + "\n"], { type: "text/csv" }));
  const a = document.createElement("a"); a.href = url; a.download = "company-lobbying-vs-market-cap-2025.csv"; a.click(); URL.revokeObjectURL(url);
}

const SECTOR = { ...Object.fromEntries(Object.entries(GROUPS).map(([k, g]) => [k, g.label])), other: "Other" };

function LobbyingVsMarketCap({ data }) {
  const { rows, medians } = data;
  const [sort, setSort] = useState({ key: "spend", dir: "desc" });
  const sorted = useMemo(() => {
    const val = { name: (r) => r.n, sector: (r) => SECTOR[r.g], spend: (r) => r.spend, mcap: (r) => r.mcap, per: perMillion }[sort.key];
    return [...rows].sort((a, b) => { const p = val(a), q = val(b); return (p < q ? -1 : p > q ? 1 : 0) * (sort.dir === "asc" ? 1 : -1); });
  }, [rows, sort]);
  const onSort = (key) => setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" }));
  const columns = [
    { key: "name", header: "Company", sortable: true, render: (r) => <><Link to={`/ticker/${encodeURIComponent(r.t)}`}>{r.n}</Link> <span style={{ color: "#505a5f" }}>{r.t}</span></> },
    { key: "sector", header: "Sector", sortable: true, hideBelow: "sm", render: (r) => SECTOR[r.g] },
    { key: "spend", header: "Lobbying in 2025", align: "right", sortable: true, render: (r) => money(r.spend) },
    { key: "mcap", header: "Market cap", align: "right", sortable: true, hideBelow: "sm", render: (r) => money(r.mcap) },
    { key: "per", header: "Per $1M of market cap", align: "right", sortable: true, render: (r) => `$${Math.round(perMillion(r)).toLocaleString("en-US")}` },
  ];
  const order = Object.keys(GROUPS).sort((a, b) => medians[a] - medians[b]);
  return (
    <>
      <h1 className="dk-h1">Tech companies spend the least on lobbying for their size, defense the most</h1>
      <p className="govuk-body-l">
        Median federal lobbying in 2025 per $1M of market cap (October 2026), across {rows.length} US companies traded by members of Congress:{" "}
        {order.map((k, i) => <React.Fragment key={k}>{i ? ", " : ""}<strong style={{ color: GROUPS[k].text }}>{GROUPS[k].label.toLowerCase()}</strong> ${medians[k]}</React.Fragment>)}.
      </p>
      <ChartCard
        id="lobbying-mcap-title"
        title="Lobbying spend in 2025 against market cap, by company"
        tabs={[
          { label: "Chart", content: <LobbyingScatter rows={rows} /> },
          { label: "Tabular data", short: "Tabular", scroll: true, content: <DataTable rows={sorted} columns={columns} rowKey={(r) => r.t} sort={sort} onSort={onSort} /> },
          { label: "Download", content: <><p className="govuk-body">All {rows.length} companies as a CSV: lobbying in 2025, market cap, sector and lobbying per $1M of market cap.</p><button type="button" className="govuk-button govuk-button--secondary" onClick={() => downloadLobbying(rows)}>Download CSV</button></> },
        ]}
        footer={<p>Source: <ExtLink href="https://lda.gov/">LDA.gov</ExtLink> filings (2025), SEC share counts and recent prices.</p>}
      />
      <section className="insight-about">
        <h2>About the data</h2>
        <ul>
          <li>The companies are US-listed, traded by members of Congress, with at least $2B market cap and $100K of lobbying.</li>
          <li>Lobbying is what each company reported spending on federal lobbying in 2025. Market cap is from SEC share counts and recent prices, as of October 2026.</li>
          <li>Lobbying per $1M of market cap is the lobbying spend divided by market cap in millions. The sector figures above are medians across each sector&apos;s companies.</li>
        </ul>
      </section>
    </>
  );
}

export default function InsightPage({ slug, data }) {
  const insight = insightBySlug(slug);
  const { flows = [], lobbyingMcap } = data;
  if (!insight) return <div className="dk-container"><main className="govuk-main-wrapper"><h1 className="dk-h1">Insight not found</h1><p className="govuk-body"><Link to="/insights">See all insights</Link></p></main></div>;
  return (
    <div className="dk-container">
      <main className="govuk-main-wrapper" id="main-content">
        {insight.slug === "congress-demographics" && <Demographics />}
        {insight.slug === "weekly-trading" && flows.length > 0 && <WeeklyTrading flows={flows} />}
        {insight.slug === "committee-trades" && <CommitteeTrades />}
        {insight.slug === "trump-stocks-2026" && <TrumpStocks />}
        {insight.slug === "trump-trades" && <TrumpTrades />}
        {insight.slug === "trump-nvidia" && <NvidiaHuang />}
        {insight.slug === "pacs-members-of-congress" && <PacReach />}
        {insight.slug === "ai-donations-huang-hearing" && <AiDonations />}
        {insight.slug === "trade-concentration" && <TradeConcentration />}
        {insight.slug === "congress-vs-sp500" && <CongressVsMarket />}
        {insight.slug === "congress-generations" && <CongressGenerations />}
        {insight.slug === "lobbying-vs-market-cap" && lobbyingMcap && <LobbyingVsMarketCap data={lobbyingMcap} />}
        <RelatedContent
          LinkComponent={Link}
          groups={[
            {
              title: "More insights",
              links: [
                ...INSIGHTS.filter((i) => i.slug !== insight.slug).slice(0, 2).map((i) => ({ href: `/insights/${i.slug}`, label: i.title, meta: "Congress Trades", internal: true })),
                ...moreInsights.slice(0, 3).map((i) => ({ href: i.url, label: i.title, meta: i.site })),
              ],
              more: { href: "https://www.kadoa.com/insights", label: "All insights" },
            },
          ]}
        />
      </main>
    </div>
  );
}
