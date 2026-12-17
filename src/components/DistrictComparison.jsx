import { useState } from "react";
import { ExtLink } from "../ui";
import { groups, pct } from "../static/demographics";
import "../kit/about.css";

function Members({ area, chamber }) {
  const names = area.members.map(m => m.name + " (" + m.party + "), " + m.age);
  if (names.length < (chamber === "Senate" ? 2 : 1)) names.push("Vacant seat");
  return <p><strong>{chamber}</strong> · {names.join(" · ")}</p>;
}

function Lookup({ areas, us, averages }) {
  const [metric, setMetric] = useState(0);
  const [code, setCode] = useState("");
  const [number, setNumber] = useState("");
  const state = areas.find(s => s.code === code);
  const district = state?.districts.find(d => String(d.number) === number);
  const columns = [["US", us], ["State", state?.values], ["District", district?.values]].filter(([, v]) => v);
  const rows = groups.slice(1).flatMap(group => group.rows);
  const labels = rows.map(row => row[0]);
  const seats = groups[1].seats;
  return <div>
    <p>How closely did each party’s lawmakers resemble the people they represented?</p>
    <div className="district-controls">
      <label>Population group<select value={metric} onChange={event => setMetric(Number(event.target.value))}>
        {labels.map((label, i) => <option key={label} value={i}>{label}</option>)}
      </select></label>
    </div>
    <table>
      <caption className="dk-visually-hidden">{labels[metric]} as a share of residents and lawmakers</caption>
      <thead><tr><th scope="col">Party</th><th scope="col">Residents</th><th scope="col">Lawmakers</th></tr></thead>
      <tbody aria-live="polite">{["Democrats", "Republicans"].map((party, i) => <tr key={party}>
        <th scope="row">{party}</th><td>{pct(averages[i][metric])}</td>
        <td>{pct(100 * rows[metric][i + 2] / seats[i])}</td>
      </tr>)}</tbody>
    </table>
    <p className="district-note">Resident shares average the districts and states each party represented. Each occupied seat counts once, so residents can count more than once.</p>
    <h3>Who represented your area on January 3, 2025?</h3>
    <div className="district-controls">
      <label>State<select value={code} onChange={event => {
        const next = areas.find(s => s.code === event.target.value);
        setCode(event.target.value);
        setNumber(next?.districts.length === 1 ? "0" : "");
      }}>
        <option value="">Choose a state</option>
        {areas.map(s => <option value={s.code} key={s.code}>{s.name}</option>)}
      </select></label>
      {state && <label>House district<select value={number} disabled={state.districts.length === 1} onChange={event => setNumber(event.target.value)}>
        {state.districts.length > 1 && <option value="">Choose a district</option>}
        {state.districts.map(d => <option key={d.number} value={d.number}>{d.number ? "District " + d.number : "At large"}</option>)}
      </select></label>}
    </div>
    <div aria-live="polite">
      {state && <Members area={state} chamber="Senate" />}
      {district && <Members area={district} chamber="House" />}
    </div>
    {state && <table>
      <caption>Residents in {state.name}{district && (number === "0" ? " at large" : " and District " + number)}</caption>
      <thead><tr><th scope="col">Group</th>{columns.map(([title]) => <th key={title} scope="col">{title}</th>)}</tr></thead>
      <tbody>{labels.map((label, i) => <tr key={label}>
        <th scope="row">{label}</th>
        {columns.map(([title, data]) => <td key={title}>{pct(data[i])}
          <span className="demo-track" aria-hidden="true"><i style={{width: data[i] + "%"}} /></span>
        </td>)}
      </tr>)}</tbody>
    </table>}
    <p className="district-note">The <ExtLink href="https://www.census.gov/programs-surveys/acs/geography-acs/geography-boundaries-by-year/2024.html">2024 American Community Survey</ExtLink> uses the 119th Congress boundaries. Its estimates can differ slightly from the national figures above. Race and ethnicity cover all residents. Age and gender cover adults 25 and older. The survey does not ask about religion. Member names, parties and ages come from <ExtLink href="https://github.com/unitedstates/congress-legislators">Congress Legislators</ExtLink>.</p>
  </div>;
}

export default function DistrictComparison() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  async function load() {
    setFailed(false);
    try {
      const module = await import("../static/district-demographics.json");
      setData(module.default);
    } catch {
      setFailed(true);
    }
  }
  return <details className="dk-about__method district-lookup" onToggle={e => {
    if (e.currentTarget.open && !data) load();
  }}>
    <summary>Compare your district and state with the US</summary>
    {data ? <Lookup {...data} /> : failed
      ? <p role="alert">District data couldn’t load. <button onClick={load}>Try again</button></p>
      : <p role="status">Loading district data…</p>}
  </details>;
}
