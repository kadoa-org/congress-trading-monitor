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
            {!counts && percent !== null && <span className="demo-track" aria-hidden="true"><i style={{ width: percent + "%" }} /></span>}
          </td>)}
        </tr>)}</tbody>
      </table>;
    })}
  </div>;
}

export default function Demographics() {
  return <>
    <h1 className="dk-h1">How closely does Congress reflect America?</h1>
    <p className="govuk-body-l">When the 119th Congress opened, three of the 532 members in Pew’s study reported no religious affiliation (0.6%), compared with 28% of US adults. Another 21 members’ affiliations were unknown.</p>
    <ChartCard id="demographics" title="The 119th Congress at the start of its term, January 2025"
      description="The US comparison includes nonvoters. Democrats include two independents who caucused with them."
      tabs={[
        {label: "Overview", short: "Chart", content: <ChamberComparison />},
        {label: "By party", short: "Party", content: <Comparison />},
        {label: "By chamber", short: "Chamber", content: <Comparison chamber />},
        {label: "Member counts", short: "Counts", content: <Comparison counts />},
      ]}
      footer={<p>Source: Pew Research Center on {groups.slice(0, 3).map(({ name, href }, i) =>
        <span key={name}>{i === 1 ? ", " : i === 2 ? " and " : ""}<ExtLink href={href}>{name.toLowerCase()}</ExtLink></span>)}. Age data from <ExtLink href="https://github.com/unitedstates/congress-legislators">Congress Legislators</ExtLink> and the <ExtLink href={groups[3].href}>US Census Bureau</ExtLink>. The overview groups smaller faiths, including some Christian denominations, under “Other affiliations.”</p>}
    />
    <section className="insight-about">
      <h2>Where did the parties differ from the public?</h2>
      <p className="govuk-body">Catholics made up a larger share of both parties in Congress than of US adults. They accounted for 32% of Democrats, 25% of Republicans and 20% of the public.</p>
      <p className="govuk-body">Women held <ExtLink href={groups[2].href}>150 seats</ExtLink>, up from <ExtLink href="https://cawp.rutgers.edu/news-media/press-releases/women-officeholders-2019">127 in 2019</ExtLink>. Republicans accounted for 19 of the 23 additional seats held by women.</p>
      <p className="govuk-body">Both parties skewed older. Only 38 of 533 members (7%) were under 40, compared with 29% of US residents aged 25 and older.</p>
      <p className="govuk-body"><Link to="/insights/congress-generations">How the age of Congress has changed since 1945</Link></p>
    </section>
    <section className="insight-about">
      <h2>About the data</h2>
      <ul>
        <li>We compare 533 voting members on January 3, 2025, with the US public. The figures describe the country as a whole. Individual districts and party electorates can differ.</li>
        <li>Pew’s religion survey covered 532 members because it assumed different vacancies. Members reported their religious affiliation. Pew did not ask about belief or worship. Pew used 2023 surveys of US adults and a 2019–20 survey for the Jewish share.</li>
        <li>Hispanic people can be of any race. Five House members appear in two groups in the chamber table. Each counts once in the party totals. Pew’s 84%–16% split of 139 minority members implies 117 Democrats and 22 Republicans.</li>
        <li>Race and ethnicity cover the full US population. Gender and age use residents aged 25 and older. We calculated members’ ages on opening day and used July 2025 Census estimates for the public.</li>
      </ul>
    </section>
  </>;
}
