import { useState } from "react";
import LinkedChartCard from "./LinkedChartCard";
import { FilterSelect } from "../kit";
import { groups, pct } from "../static/demographics";
import { states, averages, us } from "../static/district-overview.json";

const rows = groups.slice(1).flatMap(group => group.rows);
const metrics = rows.map(([name]) => [name, name]);
const stateOptions = [["", "Choose a state"], ...states];

function Members({ area, chamber }) {
  const names = area.members.map(m => m.name + " (" + m.party + "), age " + m.age);
  if (names.length < (chamber === "Senate" ? 2 : 1)) names.push("Vacant seat");
  return <p><strong>{chamber}</strong> · {names.join(" · ")}</p>;
}

function Bars({ title, items }) {
  return <div className="district-bars">
    <h3>{title}</h3>
    <dl>{items.map(([label, value]) => <div key={label}>
      <dt>{label}</dt>
      <dd><span aria-hidden="true"><i style={{ width: value + "%" }} /></span>{pct(value)}</dd>
    </div>)}</dl>
  </div>;
}

function LocalArea({ index, group, filter }) {
  const [code, setCode] = useState("");
  const [number, setNumber] = useState("");
  const [areas, setAreas] = useState(null);
  const [failed, setFailed] = useState(false);
  async function loadAreas() {
    setFailed(false);
    try {
      const data = await import("../static/district-demographics.json");
      setAreas(data.default);
    } catch {
      setFailed(true);
    }
  }
  const state = areas?.find(s => s.code === code);
  const district = state?.districts.length === 1 ? state.districts[0] : state?.districts.find(d => String(d.number) === number);
  const items = [["US", us[index]]];
  if (state) items.push([state.name, state.values[index]]);
  if (district?.number) items.push([code + "–" + number, district.values[index]]);
  return <>
    <div className="district-controls">
      {filter}
      <FilterSelect label="State" options={stateOptions} value={code} onChange={next => {
        setCode(next);
        setNumber("");
        if (next && !areas) loadAreas();
      }} />
      {state && state.districts.length > 1 && <FilterSelect label="House district" value={number} onChange={setNumber}
        options={[["", "Choose a district"], ...state.districts.map(d => [String(d.number), "District " + d.number])]} />}
    </div>
    <div aria-live="polite">
      {code && !areas && (failed
        ? <p role="alert">District data couldn’t load. <button type="button" onClick={loadAreas}>Try again</button></p>
        : <p role="status">Loading districts…</p>)}
      <Bars title={group} items={items} />
      {state && <div className="district-members">
        <h3>Members on January 3, 2025</h3>
        {district && <Members area={district} chamber={district.number ? "House" : "House at large"} />}
        <Members area={state} chamber="Senate" />
      </div>}
    </div>
  </>;
}

export default function DistrictComparison({ metric, onMetric }) {
  const index = rows.findIndex(([label]) => label === metric);
  const filter = <FilterSelect label="Population group" options={metrics} value={metric} onChange={onMetric} />;
  const base = index < groups[1].rows.length ? "all residents" : "residents aged 25+";
  const group = "Share of " + base;
  return <LinkedChartCard id="district-comparison" title="How did lawmakers compare with their constituents?"
    tabs={[
      { anchor: "district-comparison", label: "By party", content: <>
        <div className="district-controls">{filter}</div>
        <div aria-live="polite">
          {["Democrats", "Republicans"].map((party, i) => <Bars key={party} title={party} items={[
            ["Lawmakers", 100 * rows[index][i + 2] / groups[1].seats[i]],
            ["Residents", averages[i][index]],
          ]} />)}
        </div>
        <p className="district-base">Each seat counts equally. Figures include {base}.</p>
      </> },
      { anchor: "by-district", label: "By district", content: <LocalArea filter={filter} index={index} group={group} /> },
    ]}
    footer={<p>January 2025 · 2024 American Community Survey</p>}
  />;
}
