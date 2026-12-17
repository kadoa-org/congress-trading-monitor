import HouseAssets from "./HouseAssets";
import { useEffect, useState } from "react";
import LinkedChartCard from "./LinkedChartCard";
import DistrictComparison from "./DistrictComparison";
import { INSIGHTS } from "../insights";
import ChamberComparison from "./ChamberComparison";
import { ChartCard } from "../kit";
import { ExtLink } from "../ui";
import { education, groups, pct, values, raceByChamber, representationGaps } from "../static/demographics";
import "./demographics.css";

function Education() {
  return <table className="education-comparison">
    <caption>Education <span>US adults aged 25+ compared with each chamber</span></caption>
    <thead><tr><th scope="col">Highest degree</th><th scope="col">US</th><th scope="col">House</th><th scope="col">Senate</th></tr></thead>
    <tbody>{education.rows.map(([label, ...shares]) => <tr key={label}>
      <th scope="row">{label}</th>
      {shares.map((share, i) => <td key={i}>{share}%
        <span className="demo-track" aria-hidden="true"><i style={{ width: share + "%" }} /></span>
      </td>)}
    </tr>)}</tbody>
  </table>;
}

function Comparison({ counts = false, chamber = false }) {
  return <div className={chamber ? "demo-grid demo-chamber" : counts ? "demo-grid demo-counts" : "demo-grid"}>
    {groups.map(({ name, base, seats, rows }) => {
      const columns = values(rows[0], seats, chamber);
      const visible = chamber && name === "Race and ethnicity"
        ? raceByChamber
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
        {chamber && name === "Race and ethnicity" && <tfoot><tr><td colSpan={5} style={{ textAlign: "left" }}>Pew counts five House members in two groups. This table uses Pew’s original US estimates.</td></tr></tfoot>}
      </table>;
    })}
    {chamber && <Education />}
  </div>;
}

function RepresentationGaps() {
  const position = gap => 50 + gap / 80 * 100;
  return <ChartCard id="representation-gaps" title="Where were the biggest gaps by party?"
    footer={<p>Sources: <ExtLink href={groups[0].href}>Pew Research Center</ExtLink>, <ExtLink href="https://github.com/unitedstates/congress-legislators">Congress Legislators</ExtLink> and the <ExtLink href={groups[3].href}>US Census Bureau</ExtLink>.</p>}>
    <div className="representation">
      <strong>Difference from the US share in percentage points, January 2025</strong>
      <div className="gap-line gap-scale" aria-hidden="true">
        <div>{[-40, -20, 0, 20, 40].map(tick => <span key={tick} style={{ left: position(tick) + "%" }}>
          {tick > 0 ? "+" + tick : String(tick).replace("-", "−")}
        </span>)}</div>
      </div>
      {representationGaps.map(({ title, base, us, parties }) => {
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
  // Restore links to static charts after the router resets scroll on page load.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id !== "house-assets" && id !== "representation-gaps") return;
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, []);
  const [metric, setMetric] = useState("Women");
  const article = INSIGHTS.find(i => i.slug === "congress-demographics");
  return <>
    <h1 className="dk-h1">{article.title}</h1>
    <p className="govuk-body-l">{article.summary}</p>
    <LinkedChartCard id="demographics" title="119th Congress, January 2025" mobileSelect="View demographic data"
      tabs={[
        {anchor: "demographics", label: "Charts", content: <ChamberComparison onCompare={setMetric} />},
        {anchor: "by-party", label: "By party", content: <Comparison />},
        {anchor: "by-chamber", label: "By chamber", content: <Comparison chamber />},
        {anchor: "member-counts", label: "Member counts", content: <Comparison counts />},
      ]}
      footer={<p>Source: Pew Research Center on {groups.slice(0, 3).map(({ name, href }, i) =>
        <span key={name}>{i === 1 ? ", " : i === 2 ? " and " : ""}<ExtLink href={href}>{name.toLowerCase()}</ExtLink></span>)}. Age data from <ExtLink href="https://github.com/unitedstates/congress-legislators">Congress Legislators</ExtLink> and the <ExtLink href={groups[3].href}>US Census Bureau</ExtLink>. The overview groups smaller faiths, including some Christian denominations, under “Other affiliations.”</p>}
    />
    <DistrictComparison metric={metric} onMetric={setMetric} />
    <RepresentationGaps />
    <HouseAssets />
    <section className="insight-about">
      <h2>About the data</h2>
      <ul>
        <li>We compared 533 voting members on January 3, 2025, with the US public. Democratic totals include two independents who caucused with the party.</li>
        <li>Age and gender comparisons cover US residents aged 25 and older. Race and ethnicity cover the <ExtLink href="https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/national/asrh/nc-est2024-alldata-r-file10.csv">full population</ExtLink>.</li>
        <li>Party charts use Pew and <ExtLink href="https://www.everycrsreport.com/files/2025-05-21_R48535_a362bf7c235428f18436e1abbcbf9a30881b0002.pdf">Congressional Research Service</ExtLink> data. They count Black Hispanic members as Hispanic and Black Asian members as multiracial.</li>
        <li>Pew’s religion survey covered 532 members. “No affiliation” includes atheists, agnostics and people who chose “nothing in particular.”</li>
        <li>We compared <ExtLink href="https://www.everycrsreport.com/reports/R48535.html">rounded education figures for each chamber</ExtLink> with the <ExtLink href="https://data.census.gov/table/ACSDT1Y2024.B15003">2024 American Community Survey</ExtLink>.</li>
        <li>Each seat counts equally in <ExtLink href="https://www.census.gov/programs-surveys/acs/geography-acs/geography-boundaries-by-year/2024.html">district and state comparisons</ExtLink>. We ranked demographic gaps by how far either party differed from the public.</li>
        <li>We estimated wealth for 176 House members. Excluding scans, amendments and incomplete or open-ended ranges may leave out some of the wealthiest members.</li>
        <li>We used the midpoint of each <ExtLink href="https://ethics.house.gov/wp-content/uploads/2025/04/2024-Final-Instruction-Guide-4-15-2025.pdf">reported range</ExtLink> to subtract debts from assets. Lines show the lowest and highest estimates.</li>
        <li>US wealth excludes home equity. We estimated the share with at least $1 million from 13,893 households in the Census survey.</li>
      </ul>
    </section>
  </>;
}
