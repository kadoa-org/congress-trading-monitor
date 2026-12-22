import React from "react";
import CabinetSpotlight from "../components/CabinetSpotlight";
import LatestActivity from "../components/LatestActivity";
import ReturnsLeaderboard from "../components/ReturnsLeaderboard";
import TickerBoard from "../TickerBoard";
import { ChangeTag, KeyFigures } from "../kit";
import { fmtInt, fmtUSD, Link, SectionHeader } from "../ui";

// Headline figures for members of Congress over the trades disclosed in the past 30 days (stats.json `recent`, counted
// by the pipeline over every trade). They go by disclosure date: by trade date the last weeks would always look like a
// slump, because most trades are disclosed weeks later. Officials are left out, since most recent filings are the
// President's; they have their own section below.
function Headlines({ stats }) {
  const recent = stats?.recent;
  if (!recent?.trades) return null;
  const { bought, sold, topStock: top, mostActive: active } = recent;
  const direction = bought > sold * 1.1 ? "Net buying" : sold > bought * 1.1 ? "Net selling" : "Balanced";
  // Both shares rounded first, so 10% against 30% reads as 20 points.
  const lateShare = Math.round((recent.late / recent.trades) * 100);
  const allTimeLate = Math.round((stats.congressLate.late / stats.congressLate.trades) * 100);
  // Two significant figures ($21M, $8.8M): the totals are sums of estimates from ranges, so a decimal would claim
  // precision they lack, and the shorter note fits one line in a quarter-width cell.
  const fmtMillions = (v) => (v >= 1e6 ? `$${Number((v / 1e6).toPrecision(2))}M` : fmtUSD(v));
  const fmtDay = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

  return (
    <KeyFigures
      context={`${fmtInt(recent.trades)} trades by ${fmtInt(recent.members)} members of Congress disclosed in the past ${recent.days} days, up to ${fmtDay(recent.to)}.`}
      items={[
        { label: "Buying or selling", value: <Link to="/insights/weekly-trading">{direction}</Link>, title: "Estimated from the midpoints of the disclosed amount ranges", note: `${fmtMillions(bought)} bought, ${fmtMillions(sold)} sold` },
        top && {
          label: "Most bought stock",
          value: <Link to={`/ticker/${top.ticker}`}>{top.ticker}</Link>,
          title: `Bought by ${fmtInt(top.buyers)} ${top.buyers === 1 ? "member" : "members"}: ${fmtInt(top.buys)} buys and ${fmtInt(top.sells)} sells. Return against SPY since each buy, averaged.`,
          note: top.excess != null ? <><ChangeTag value={top.excess} good="up" size="small" /> vs SPY</> : `bought by ${fmtInt(top.buyers)} members`,
        },
        {
          label: "Late disclosures",
          value: `${lateShare}%`,
          title: `Filed more than 45 days after the trade. Median ${recent.medianDaysToFile} days from trade to filing.`,
          note: <><ChangeTag value={lateShare - allTimeLate} unit=" pts" size="small" /> vs {allTimeLate}% all-time</>,
        },
        active && {
          label: "Most active",
          value: <Link to={`/filer/${active.id}`}>{active.name}</Link>,
          note: `${fmtInt(active.trades)} trades`,
        },
      ]}
    />
  );
}

export default function OverviewPage({ data }) {
  const { stats, filers, tickers, trades = [], returns = [], prices = {} } = data;

  const headline = "Congress Trading Monitor";
  const subline = `Track the stock trades of Congress: ${fmtInt(stats?.totalTrades)} disclosed trades by ${fmtInt(stats?.totalFilers)} members and senior officials, read from House, Senate and OGE filings and updated daily.`;

  return (
    <div className="dk-container">
      <main className="govuk-main-wrapper" id="main-content">
        <section className="pb-[10px]">
          <div className="max-w-3xl">
            <h1 className="dk-h1">{headline}</h1>
            <p className="govuk-body-l">{subline}</p>
          </div>

          <div className="mt-10">
            <Headlines stats={stats} />
          </div>
        </section>

        <section className="pb-[60px]">
          <CabinetSpotlight filers={filers} />
        </section>

        {returns && returns.length > 0 && (
          <section className="pb-[60px]">
            <SectionHeader
              title="Biggest outperformers"
              subtitle="Dollar-weighted return against SPY since each buy. Long holds on big winners score highest."
              right={<Link to="/filers?sort=alpha">See all</Link>}
            />
            <ReturnsLeaderboard returns={returns} />
          </section>
        )}

        <section className="grid grid-cols-1 gap-[60px]">
          <div>
            <SectionHeader title="Latest activity" subtitle="The newest disclosed trades." right={<Link to="/trades">See all</Link>} />
            <LatestActivity trades={trades} />
          </div>
          <div>
            <SectionHeader title="Most traded tickers" subtitle="Stocks with the most trades, all years." right={<Link to="/tickers">See all</Link>} />
            <TickerBoard tickers={tickers.slice(0, 15)} prices={prices} />
          </div>
        </section>
      </main>
    </div>
  );
}
