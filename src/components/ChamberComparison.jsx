import { useState } from "react";
import { Link } from "../ui";
import { groups, pct } from "../static/demographics";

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
  Religion: ["#123657", "#007970", "#682f80", "#3276a6", "#65676b", "#b94a00"],
  "Race and ethnicity": ["#123657", "#3276a6"],
  Gender: ["#682f80", "#3276a6"],
  Age: ["#062942", "#00546c", "#007970", "#577c34"],
};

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
        <path fill={colors[k]} stroke="white" strokeWidth={share < 0.01 ? 0 : 1.2}
          d={`M0 0L${start}A100 100 0 ${arc} 1 ${point(offset / total).join(" ")}Z`} />
        {share >= 0.24 && (active == null || active === k) && <text x={x} y={y} textAnchor="middle" dy=".34em" fill="white"
          fontWeight="700" fontSize="24">{Math.round(share * 100)}%</text>}
      </g>;
    })}
  </svg>;
}

function Distribution({ group }) {
  const { name, base, seats: [d, r] } = group;
  const colors = palette[name];
  const rows = name === "Religion" ? religions(group) : group.rows;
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
    <h3>{name === "Religion" ? "Religious affiliation" : name}</h3>
    <div className="bench-head"><span>Democrats</span><span>{base}</span><span>Republicans</span></div>
    <div className="bench-row">
      <Pie {...pie} column={2} total={d} />
      <Pie {...pie} column={1} total={100} />
      <Pie {...pie} column={3} total={r} />
    </div>
    <table aria-label={name + " by party compared with " + base}>
      <thead><tr><th scope="col">Group</th><th scope="col">Dem.</th><th scope="col">US</th><th scope="col">Rep.</th></tr></thead>
      <tbody>{rows.map(([label, us, dem, rep], k) => <tr key={label} {...interactions(k)} className={active === k ? "is-active" : undefined}>
        <th scope="row"><button type="button" aria-pressed={pinned === k}
          onFocus={event => { if (event.target.matches(":focus-visible")) setFocus(k); }}
          onBlur={() => setFocus(null)}><i style={{ backgroundColor: colors[k] }} />{label.replace("Unknown or no answer", "Unknown").replace("Ages ", "")}</button></th>
        <td>{pct(dem * 100 / d)}</td><td>{pct(us)}</td><td>{pct(rep * 100 / r)}</td>
      </tr>)}</tbody>
    </table>
    {name === "Religion" && <p className="bench-note">Three of 532 members (0.6%) reported no religious affiliation, compared with 28% of US adults. Pew listed 21 members as unknown.</p>}
    {name === "Age" && <p className="bench-note">Only 38 members were under 40, including two senators. See <Link to="/insights/congress-generations">how the age of Congress has changed since 1945</Link>.</p>}
  </section>;
}

export default function ChamberComparison() {
  return <div className="benches">
    {groups.map(group => <Distribution group={group} key={group.name} />)}
  </div>;
}
