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
        <li>We compare 533 voting members on January 3, 2025, with the US public, including nonvoters. Individual districts and party electorates can differ.</li>
        <li>For each party, we averaged the population shares in each occupied House district and each senator’s state. Each seat has equal weight, so a resident can count more than once. We used the <ExtLink href="https://www.census.gov/programs-surveys/acs/geography-acs/geography-boundaries-by-year/2024.html">2024 American Community Survey</ExtLink> (B01001 and B03002). These estimates can differ from the national figures above. The survey does not ask about religion.</li>
        <li>The <ExtLink href="https://www.everycrsreport.com/reports/R48535.html">Congressional Research Service</ExtLink> reports education by chamber at the start of the term. The US comparison uses the <ExtLink href="https://data.census.gov/table/ACSDT1Y2024.B15003">2024 American Community Survey</ExtLink>. We subtracted the graduate share from the share with at least a bachelor’s degree. Chamber figures are approximate because the source rounds percentages.</li>
        <li>We ranked groups by the largest percentage-point difference between either party and the public. For two-part breakdowns, we show one side of the gap.</li>
        <li>We used 176 of 434 House members’ 2024 reports. We excluded scans, amendments, missing annual reports and reports without a priced asset or with any open-ended or undetermined amount. This can exclude very wealthy members. The sample does not represent all of Congress.</li>
        <li>For each report we added the midpoints of the asset ranges and subtracted the midpoints of the debt ranges. The low estimate uses minimum assets and maximum debts. The high estimate reverses those choices. We recalculated each party’s median and share with at least $1 million in each scenario. The ranges show how the choice of values affects the estimates. They do not account for missing assets or debts.</li>
        <li>The <ExtLink href="https://ethics.house.gov/wp-content/uploads/2025/04/2024-Final-Instruction-Guide-4-15-2025.pdf">House rules</ExtLink> include spouse and dependent child holdings, generally omit personal homes and federal retirement benefits, and usually require the highest debt balance during the year. A filing cannot establish actual net worth.</li>
        <li>We used the Census Bureau’s 2024 median excluding home equity. We estimated the US share with at least $1 million on the same basis from 13,893 households in the 2025 Survey of Income and Program Participation. We used December household weights based on the reference person, averaging person weights when there was no unique reference person. We excluded 39 households with inconsistent values.</li>
        <li>Democratic totals include the two independents who caucused with Democrats.</li>
        <li>Pew’s religion survey covered 532 members because it assumed different vacancies. “No affiliation” includes atheists, agnostics and people who chose “nothing in particular.” Pew did not ask about belief or worship. Pew used 2023 surveys of US adults and a 2019–20 survey for the Jewish share.</li>
        <li>We calculated party breakdowns from Pew’s opening-day totals and the <ExtLink href="https://www.everycrsreport.com/files/2025-05-21_R48535_a362bf7c235428f18436e1abbcbf9a30881b0002.pdf">Congressional Research Service</ExtLink>. We excluded nonvoting delegates and derived the Hispanic count by subtraction.</li>
        <li>For the pies and party tables, we used <ExtLink href="https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/national/asrh/nc-est2024-alldata-r-file10.csv">July 2024 Census estimates (CSV)</ExtLink>. We counted three Black Hispanic members as Hispanic and two Black Asian members as multiracial. “Multiracial or other” includes Native Hawaiians and Pacific Islanders. “Native American” includes Alaska Natives.</li>
        <li>Race and ethnicity cover the full US population. Gender and age use residents aged 25 and older. We calculated members’ ages on opening day and used July 2025 Census estimates for the public.</li>
      </ul>
    </section>
  </>;
}
