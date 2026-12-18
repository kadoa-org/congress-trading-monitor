import { useState } from "react";
import { Link } from "../ui";
import { combinedEducation, education, groups, pct } from "../static/demographics";

// Group smaller affiliations for the overview. Use the residual for the
// public because Pew reports several small survey shares as less than 1%.
function religions({ rows, seats: [d, r] }) {
  const [none, protestant, catholic, jewish] = rows;
  const unknown = rows.at(-1);
  const separate = [none, protestant, catholic, jewish, unknown];
  const other = [100, d, r].map((total, i) =>
    total - separate.reduce((sum, row) => sum + row[i + 1], 0)
  );
  return [protestant, catholic, jewish, ["Other affiliations", ...other], unknown, ["No affiliation", ...none.slice(1)]];
}

const palette = {
  Religion: ["#07243b", "#279989", "#60205e", "#498fc2", "#454954", "#c34700"],
  "Race and ethnicity": ["#07243b", "#da7900", "#60205e", "#279989", "#454954", "#498fc2"],
  Gender: ["#532258", "#498fc2"],
  Education: ["#da7900", "#07243b", "#279989"],
  Age: ["#da7900", "#60205e", "#279989", "#07243b"],
};

const lightFills = new Set(["#279989", "#498fc2", "#da7900"]);

function point(fraction, radius = 100) {
  const angle = fraction * Math.PI * 2;
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

function Pie({ rows, column, total, colors, active, interactions }) {
  let offset = 0;
  return <svg className="bench" viewBox="-100 -100 200 200" aria-hidden="true">
    {rows.map((row, k) => {
      const count = row[column];
      if (!count) return null;
      const start = point(offset / total).join(" ");
      const share = count / total;
      const [x, y] = point((offset + count / 2) / total, share > 0.75 ? 24 : 53);
      offset += count;
      const arc = count > total / 2 ? 1 : 0;
      return <g key={row[0]} {...interactions(k)} opacity={active == null || active === k ? 1 : 0.25}>
        <path fill={colors[k]} stroke="white" strokeWidth={share < 0.013 ? 0 : share < 0.03 ? 1.25 : 2.6}
          d={`M0 0L${start}A100 100 0 ${arc} 1 ${point(offset / total).join(" ")}Z`} />
        {share >= 0.24 && (active == null || active === k) && <text x={x} y={y} textAnchor="middle" dy=".34em" fill={lightFills.has(colors[k]) ? "black" : "white"}
          fontWeight="700" fontSize="26">{column === 1 ? pct(count) : Math.round(share * 100) + "%"}</text>}
      </g>;
    })}
  </svg>;
}

function Heading({ label, short }) {
  return short ? <><span className="bench-full">{label}</span><span className="bench-short">{short}</span></> : label;
}

function Distribution({ group, onCompare }) {
  const { name, base, rows: sourceRows } = group;
  const byChamber = group === education;
  const [left, right] = byChamber ? ["House", "Senate"] : ["Democrats", "Republicans"];
  const [leftTotal, rightTotal] = group.seats ?? [100, 100];
  const colors = palette[name];
  const data = name === "Religion" ? religions(group) : sourceRows;
  // Education reports rounded percentages by chamber. Other rows are member counts.
  const rows = data.map(([label, us, a, b]) => [
    label, us, a, b, byChamber ? combinedEducation(a, b) : a + b,
  ]);
  const combinedTotal = byChamber ? 100 : leftTotal + rightTotal;
  const [hover, setHover] = useState(null);
  const [pinned, setPinned] = useState(null);
  const [focus, setFocus] = useState(null);
  const active = hover ?? focus ?? pinned;
  function clear() {
    setHover(null);
    setPinned(null);
    setFocus(null);
  }
  const interactions = k => ({
    onPointerEnter: event => { if (event.pointerType === "mouse") setHover(k); },
    onPointerLeave: () => setHover(null),
    onClick: event => {
      const section = event.currentTarget.closest("section");
      section.querySelectorAll("tbody button")[k].focus({ preventScroll: true });
      clear();
      if (pinned !== k) setPinned(k);
    },
  });
  const pie = { rows, colors, active, interactions };
  return <section onKeyDown={event => { if (event.key === "Escape") clear(); }}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) clear(); }}>
    <div className={byChamber ? "bench-grid bench-chambers" : "bench-grid"}>
      <h3>{byChamber ? "Highest degree" : name === "Religion" ? "Religious affiliation" : name}</h3>
      <div className="bench-head">
        <span>{!byChamber && <img src="/congress/demographics/democratic.svg" alt="" />}<Heading label={left} short={!byChamber && "Dem."} /></span>
        <span><img src="/congress/demographics/us.svg" alt="" /><Heading label={base} short={base === "US population" && "US public"} /></span>
        <span><img src="/congress/demographics/congress.svg" alt="" />Congress</span>
        <span>{!byChamber && <img src="/congress/demographics/republican.svg" alt="" />}<Heading label={right} short={!byChamber && "Rep."} /></span>
      </div>
      <div className="bench-row">
        <Pie {...pie} column={2} total={leftTotal} />
        <Pie {...pie} column={1} total={100} />
        <Pie {...pie} column={4} total={combinedTotal} />
        <Pie {...pie} column={3} total={rightTotal} />
      </div>
      <table aria-label={name + (byChamber ? " by chamber" : " by party") + " compared with " + base}>
        <thead><tr><th scope="col">Group</th><th scope="col">{byChamber ? left : "Dem."}</th><th scope="col">US</th><th scope="col">Congress</th><th scope="col">{byChamber ? right : "Rep."}</th></tr></thead>
        <tbody>{rows.map(([label, us, leftValue, rightValue, combined], k) => <tr key={label} {...interactions(k)} className={active === k ? "is-active" : undefined}>
          <th scope="row"><button type="button" aria-pressed={pinned === k}
            onFocus={event => { if (event.target.matches(":focus-visible")) setFocus(k); }}
            onBlur={() => setFocus(null)}><i style={{ backgroundColor: colors[k] }} />{label.replace("Unknown or no answer", "Unknown").replace("Ages ", "")}</button></th>
          <td>{pct(leftValue * 100 / leftTotal)}</td><td>{pct(us)}</td>
          <td>{byChamber ? "≈" + Math.round(combined) + "%" : pct(combined * 100 / combinedTotal)}</td>
          <td>{pct(rightValue * 100 / rightTotal)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    {onCompare && name !== "Religion" && pinned !== null && <a className="district-jump" href="#district-comparison"
      onClick={() => onCompare(rows[pinned][0])}>Compare {rows[pinned][0]} by party and district</a>}
    {name === "Religion" && <p className="bench-note">Three of 532 members (0.6%) reported no religious affiliation, compared with 28% of US adults. Pew listed 21 members as unknown.</p>}
    {name === "Race and ethnicity" && <p className="bench-note">Hispanic includes people of any race. All other groups exclude Hispanic people.</p>}
    {name === "Age" && <p className="bench-note">Only 38 members were under 40, including two senators. See <Link to="/insights/congress-generations">how the age of Congress has changed since 1945</Link>.</p>}
  </section>;
}

export default function ChamberComparison({ onCompare }) {
  return <div className="benches">
    {groups.map(group => <Distribution onCompare={onCompare} group={group} key={group.name} />)}
    <Distribution group={education} />
  </div>;
}
