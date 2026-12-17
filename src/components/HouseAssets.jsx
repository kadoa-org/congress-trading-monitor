import LinkedChartCard from "./LinkedChartCard";
import { ExtLink } from "../ui";
import sample from "../static/house-assets.json";

// 2024 Census Table 1 and our weighted public-use SIPP estimate (scripts/household-wealth.py).
const publicMedian = 64810;
const publicShare = 13;
const groups = [["D", "House Democrats"], ["US", "US households"], ["R", "House Republicans"]];
const money = n => n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : "$" + Math.round(n / 1000) + "k";
const percent = n => Math.round(n) + "%";

function WealthPlot({ title, share = false }) {
  const ticks = share ? ["0%", "25%", "50%", "75%", "100%"] : ["$0", "$1M", "$2M", "$3M"];
  const format = share ? percent : money;
  const position = value => 100 * value / (share ? 100 : 3000000) + "%";
  return <section className="wealth-plot">
    <h3>{title}</h3>
    <div className="wealth-axis" aria-hidden="true">
      {ticks.map((tick, i) => <span key={tick} style={{ left: 100 * i / (ticks.length - 1) + "%" }}>{tick}</span>)}
    </div>
    {groups.map(([key, name]) => {
      const group = sample[key];
      const [low, estimate, high] = !group ? [null, share ? publicShare : publicMedian, null]
        : share ? group.million.map(n => n / group.reports * 100) : group.median;
      return <div key={key} className="wealth-row" data-group={key}>
        <span>{name}</span>
        <div className="wealth-track" aria-hidden="true">
          {ticks.map((tick, i) => <i key={tick} style={{ left: 100 * i / (ticks.length - 1) + "%" }} />)}
          {group && <span style={{ left: position(low), width: position(high - low) }} />}
          <b style={{ left: position(estimate) }} />
        </div>
        <div className="wealth-value">
          <strong>{!group && !share ? "$" + estimate.toLocaleString("en-US") : format(estimate)}</strong>
          {group && <span><span className="dk-visually-hidden">Range </span>{format(low)}–{format(high)}</span>}
        </div>
      </div>;
    })}
  </section>;
}

export default function HouseAssets() {
  return <LinkedChartCard id="house-assets" title="How wealthy are members of Congress?"
    description="We could estimate wealth for 176 of 434 House members from their 2024 disclosures. The ranges overlap too much to say which party was wealthier."
    footer={<p>Sources: <ExtLink href="https://disclosures-clerk.house.gov/FinancialDisclosure">US House Clerk</ExtLink>, <ExtLink href="https://www.census.gov/data/tables/2024/demo/wealth/wealth-asset-ownership.html">US Census Bureau</ExtLink> and our analysis of the <ExtLink href="https://www.census.gov/data/datasets/2025/demo/sipp/2025-data.html">2025 SIPP survey</ExtLink>.</p>}>
    <div className="wealth">
      <WealthPlot title="Median assets minus debts" />
      <WealthPlot title="Share with at least $1 million after debts" share />
      <p><strong>How the figures differ</strong> US household figures exclude home equity. House members generally report mortgages but leave out the value of their homes. The sample covers {sample.D.reports} Democrats and {sample.R.reports} Republicans in the House.</p>
    </div>
  </LinkedChartCard>;
}
