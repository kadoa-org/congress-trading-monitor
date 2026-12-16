import ChamberComparison from "./ChamberComparison";
import { ChartCard } from "../kit";
import { ExtLink, Link } from "../ui";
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
            {!counts && <span className="demo-track" aria-hidden="true"><i style={{ width: percent + "%" }} /></span>}
          </td>)}
        </tr>)}</tbody>
      </table>;
    })}
  </div>;
}

export default function Demographics() {
  return <>
    <h1 className="dk-h1">How closely does Congress reflect America?</h1>
    <p className="govuk-body-l">28% of US adults reported no religious affiliation. Just three of the 532 members in Pew’s study of the 119th Congress said the same. Another 21 members’ affiliations were unknown.</p>
    <ChartCard id="demographics" title="The 119th Congress, January 2025"
      description="The US figures cover the public, including nonvoters. Democratic totals include two independents who caucused with the party."
      tabs={[
        {label: "Overview", short: "Chart", content: <ChamberComparison />},
        {label: "By party", short: "Party", content: <Comparison />},
        {label: "By chamber", short: "Chamber", content: <Comparison chamber />},
        {label: "Member counts", short: "Counts", content: <Comparison counts />},
      ]}
      footer={<p>Source: Pew Research Center on {groups.map(({ name, href }, i) =>
        <span key={name}>{i === 1 ? ", " : i === 2 ? " and " : ""}<ExtLink href={href}>{name.toLowerCase()}</ExtLink></span>)}. Selected religious groups shown.</p>}
    />
    <section className="insight-about">
      <h2>What changed in six years?</h2>
      <p className="govuk-body">In the <ExtLink href="https://www.pewresearch.org/religion/2019/01/03/faith-on-the-hill-116/">116th Congress</ExtLink>, one member reported no religious affiliation. In the 119th, three did. The corresponding share of US adults rose from 23% to 28% in the surveys Pew used.</p>
      <p className="govuk-body">Catholics made up a larger share of both parties in Congress than of US adults in both studies. In the 119th Congress, 32% of Democrats and 25% of Republicans identified as Catholic, compared with 20% of US adults.</p>
      <p className="govuk-body">Women held <ExtLink href="https://cawp.rutgers.edu/news-media/press-releases/women-officeholders-2019">127 seats in 2019</ExtLink> and <ExtLink href={groups[2].href}>150 in 2025</ExtLink>. Republicans accounted for 19 of the 23 additional seats held by women.</p>
      <p className="govuk-body"><Link to="/insights/congress-generations">How the age of Congress has changed since 1945</Link></p>
    </section>
    <section className="insight-about">
      <h2>Who’s included?</h2>
      <p className="govuk-body">Pew counted 533 voting members of the House and Senate on January 3, 2025. Its earlier religion survey covered 532 members because it anticipated different vacancies.</p>
      <p className="govuk-body">Pew recorded how members described their religion. Affiliation alone can’t tell us what someone believes or how often they worship. “No religious affiliation” includes atheists, agnostics and people who chose “nothing in particular.” Unknown answers are separate.</p>
      <p className="govuk-body">Five House members appear in two racial or ethnic groups in the chamber view. Each counts once in the party totals. Pew counted 139 racial or ethnic minority members. Its 84%–16% split implies 117 Democrats and 22 Republicans.</p>
      <p className="govuk-body">Pew used US adults for religion, the full population for race and ethnicity, and adults aged 25 and older for gender. The 28% figure comes from a 2023 survey. The US benchmark for Native Americans includes Alaska Natives.</p>
    </section>
  </>;
}
