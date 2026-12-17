import { INSIGHTS } from "../insights";
import ChamberComparison from "./ChamberComparison";
import { ChartCard } from "../kit";
import { ExtLink } from "../ui";
import { groups, pct, values, raceByChamber } from "../static/demographics";
import "./demographics.css";

function Comparison({ counts = false, chamber = false }) {
  return <div className={chamber ? "demo-grid demo-chamber" : counts ? "demo-grid demo-counts" : "demo-grid"}>
    {groups.map(({ name, base, seats, rows }) => {
      const columns = values(rows[0], seats, chamber);
      const visible = chamber && name === "Race and ethnicity"
        ? [rows[0], ...raceByChamber]
        : rows;
      return <table key={name}>
        <caption>{name} <span>{counts ? `${seats[0]} Democrats · ${seats[1]} Republicans` : "US comparison · " + base}</span></caption>
        <thead><tr><th scope="col">{counts ? "Members" : "Share"}</th>
          {columns.map(({ label }, i) => counts && !i ? null : <th key={label} scope="col">
            <span className="demo-long">{label}</span><span className="demo-short">{(chamber ? ["US","All","House","Senate"] : ["US","All","Dem.","Rep."])[i]}</span>
          </th>)}</tr></thead>
        <tbody>{visible.map((row) => <tr key={row[0]}>
          <th scope="row">{row[0]}</th>
          {values(row, seats, chamber).map(({ label, percent, count }) => counts && count == null ? null : <td key={label}>
            {counts ? count : pct(percent)}
            {!counts && percent !== null && <span className="demo-track" aria-hidden="true"><i style={{ width: percent + "%" }} /></span>}
          </td>)}
        </tr>)}</tbody>
      </table>;
    })}
  </div>;
}

function RepresentationGaps() {
  // Binary categories have equal and opposite gaps. Count each pair once.
  const comparisons = groups.flatMap(({ rows, seats, base }) =>
    rows.filter(([, us], index) => us != null && (rows.length !== 2 || index === 0))
      .map(row => {
        const [us, , ...parties] = values(row, seats);
        const largest = Math.max(...parties.map(party => Math.abs(party.percent - us.percent)));
        return { title: row[0], base, us, parties, largest };
      })
  ).sort((a, b) => b.largest - a.largest).slice(0, 5);
  const position = gap => 50 + gap / 80 * 100;
  return <ChartCard id="representation-gaps" title="Where were the biggest gaps?"
    footer={<p>Sources: <ExtLink href={groups[0].href}>Pew Research Center</ExtLink>, <ExtLink href="https://github.com/unitedstates/congress-legislators">Congress Legislators</ExtLink> and the <ExtLink href={groups[3].href}>US Census Bureau</ExtLink>.</p>}>
    <div className="representation">
      <strong>Difference from the US share in percentage points, January 2025</strong>
      <div className="gap-line gap-scale" aria-hidden="true">
        <div>{[-40, -20, 0, 20, 40].map(tick => <span key={tick} style={{ left: position(tick) + "%" }}>
          {tick > 0 ? "+" + tick : String(tick).replace("-", "−")}
        </span>)}</div>
      </div>
      {comparisons.map(({ title, base, us, parties }) => {
        return <section key={title}>
          <h3>{title} <span>{pct(us.percent)} of {base}</span></h3>
          {parties.map(({ label, percent }) => {
            const gap = percent - us.percent;
            return <div className="gap-line" key={label}>
              <span>{label}</span>
              <div className="gap-track" aria-hidden="true">
                <i style={{ left: position(Math.min(gap, 0)) + "%", width: Math.abs(gap) / 80 * 100 + "%" }} />
              </div>
              <strong>{gap < 0 ? "−" : "+"}{Math.abs(gap).toFixed(1)}<span className="dk-visually-hidden"> percentage points</span></strong>
            </div>;
          })}
        </section>;
      })}
    </div>
  </ChartCard>;
}

export default function Demographics() {
  const article = INSIGHTS.find(i => i.slug === "congress-demographics");
  return <>
    <h1 className="dk-h1">{article.title}</h1>
    <p className="govuk-body-l">{article.summary}</p>
    <ChartCard id="demographics" title="119th Congress, January 2025" mobileSelect="View demographic data"
      tabs={[
        {label: "Charts", content: <ChamberComparison />},
        {label: "By party", content: <Comparison />},
        {label: "By chamber", content: <Comparison chamber />},
        {label: "Member counts", content: <Comparison counts />},
      ]}
      footer={<p>Source: Pew Research Center on {groups.slice(0, 3).map(({ name, href }, i) =>
        <span key={name}>{i === 1 ? ", " : i === 2 ? " and " : ""}<ExtLink href={href}>{name.toLowerCase()}</ExtLink></span>)}. Age data from <ExtLink href="https://github.com/unitedstates/congress-legislators">Congress Legislators</ExtLink> and the <ExtLink href={groups[3].href}>US Census Bureau</ExtLink>. The overview groups smaller faiths, including some Christian denominations, under “Other affiliations.”</p>}
    />
    <RepresentationGaps />
    <section className="insight-about">
      <h2>About the data</h2>
      <ul>
        <li>We compare 533 voting members on January 3, 2025, with the US public, including nonvoters. Individual districts and party electorates can differ.</li>
        <li>We ranked groups by the largest percentage-point difference between either party and the public. For two-part breakdowns, we show one side of the gap.</li>
        <li>Democratic totals include the two independents who caucused with Democrats.</li>
        <li>Pew’s religion survey covered 532 members because it assumed different vacancies. “No affiliation” includes atheists, agnostics and people who chose “nothing in particular.” Pew did not ask about belief or worship. Pew used 2023 surveys of US adults and a 2019–20 survey for the Jewish share.</li>
        <li>Hispanic people can be of any race. Five House members appear in two groups in the chamber table. Each counts once in the party totals. Pew’s 84%–16% split of 139 minority members implies 117 Democrats and 22 Republicans.</li>
        <li>Race and ethnicity cover the full US population. Gender and age use residents aged 25 and older. We calculated members’ ages on opening day and used July 2025 Census estimates for the public.</li>
      </ul>
    </section>
  </>;
}
