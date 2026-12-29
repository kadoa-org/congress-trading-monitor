import React from "react";
import CabinetSpotlight from "../components/CabinetSpotlight";
import LatestActivity from "../components/LatestActivity";
import ReturnsLeaderboard from "../components/ReturnsLeaderboard";
import TickerBoard from "../TickerBoard";
import { ChangeTag } from "../kit";
import { INSIGHTS } from "../insights";
import { SummaryFigures, TopicCard, TopicCards, TopicSection } from "../TopicCards";
import { fmtInt, fmtUSD } from "../ui";

// Members of Congress over the trades disclosed in the past 30 days (stats.json `recent`, counted by the pipeline over
// every trade). They go by disclosure date: by trade date the last weeks would always look like a slump, because most
// trades are disclosed weeks later. Late filing is counted in members, because one member's bulk filing can be most of
// a month's trades. Officials are left out, since most recent filings are the President's; they have their own section.
function RecentTrades({ recent }) {
  if (!recent?.trades) return null;
  const { bought, sold, topStock: top, mostActive: active } = recent;
  // Two significant figures ($21M, $8.8M): the totals are sums of estimates from ranges, so a decimal would claim
  // precision they lack.
  const fmtMillions = (v) => (v >= 1e6 ? `$${Number((v / 1e6).toPrecision(2))}M` : fmtUSD(v));
  const direction = bought > sold * 1.1 ? "Net buying" : sold > bought * 1.1 ? "Net selling" : "Balanced";

  return (
    <SummaryFigures
      items={[
        { label: `Trades, past ${recent.days} days`, value: direction, to: "/insights/weekly-trading", detail: `${fmtMillions(bought)} bought, ${fmtMillions(sold)} sold` },
        top && { label: "Bought by most members", value: top.ticker, to: `/ticker/${top.ticker}`, detail: top.excess != null ? <><ChangeTag value={top.excess} good="up" size="small" /> vs the S&P 500</> : `${fmtInt(top.buyers)} members` },
        { label: "Members disclosing late", value: `${fmtInt(recent.lateMembers)} of ${fmtInt(recent.members)}`, detail: "Over 45 days after a trade" },
        active && { label: "Most active", value: active.name, to: `/filer/${active.id}`, detail: `${fmtInt(active.trades)} of ${fmtInt(recent.trades)} trades` },
      ]}
    />
  );
}

export default function OverviewPage({ data }) {
  const { stats, filers, tickers, trades = [], returns = [], prices = {} } = data;

  return (
    <div className="dk-container">
      <main className="govuk-main-wrapper" id="main-content">
        <div className="max-w-3xl">
          <h1 className="dk-h1">Congress Trading Monitor</h1>
          <p className="govuk-body-l">The stock trades of members of Congress and senior officials, read from House, Senate and OGE filings.</p>
        </div>

        <RecentTrades recent={stats?.recent} />
        <CabinetSpotlight filers={filers} />

        {returns?.length > 0 && (
          <TopicSection title="Biggest outperformers" to="/filers?sort=alpha" desc="Dollar-weighted return against SPY since each buy. Long holds on big winners score highest.">
            <ReturnsLeaderboard returns={returns} />
          </TopicSection>
        )}
        <TopicSection title="Latest trades" to="/trades">
          <LatestActivity trades={trades} />
        </TopicSection>
        <TopicSection title="Most traded tickers, all years" to="/tickers">
          <TickerBoard tickers={tickers.slice(0, 15)} prices={prices} />
        </TopicSection>
        <TopicSection title="Latest insights" to="/insights">
          <TopicCards>
            {INSIGHTS.slice(0, 3).map((i) => <TopicCard key={i.slug} title={i.title} to={`/insights/${i.slug}`} desc={i.summary} />)}
          </TopicCards>
        </TopicSection>
      </main>
    </div>
  );
}
