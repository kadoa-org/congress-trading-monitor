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
  return [protestant, catholic, jewish, ["Other affiliations", ...other], unknown, ["Unaffiliated", ...none.slice(1)]];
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

function Pie({ rows, column, total, colors }) {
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
      return <g key={row[0]}>
        <path fill={colors[k]} stroke="white" strokeWidth={share < 0.01 ? 0 : 1.2}
          d={`M0 0L${start}A100 100 0 ${arc} 1 ${point(offset / total).join(" ")}Z`} />
        {share >= 0.24 && <text x={x} y={y} textAnchor="middle" dy=".34em" fill="white"
          fontWeight="700" fontSize="24">{Math.round(share * 100)}%</text>}
      </g>;
    })}
  </svg>;
}

function Distribution({ group }) {
  const { name, base, seats: [d, r] } = group;
  const colors = palette[name];
  const rows = name === "Religion" ? religions(group) : group.rows;
  return <section>
    <h3>{name === "Religion" ? "Religious affiliation" : name}</h3>
    <div className="bench-head"><span>Democrats</span><span>{base}</span><span>Republicans</span></div>
    <div className="bench-row">
      <Pie rows={rows} column={2} total={d} colors={colors} />
      <Pie rows={rows} column={1} total={100} colors={colors} />
      <Pie rows={rows} column={3} total={r} colors={colors} />
    </div>
    <table aria-label={name + " by party compared with " + base}>
      <thead><tr><th scope="col">Group</th><th scope="col">Dem.</th><th scope="col">US</th><th scope="col">Rep.</th></tr></thead>
      <tbody>{rows.map(([label, us, dem, rep], k) => <tr key={label}>
        <th scope="row"><i style={{ backgroundColor: colors[k] }} />{label.replace("Unknown or no answer", "Unknown").replace("Ages ", "")}</th>
        <td>{pct(dem * 100 / d)}</td><td>{pct(us)}</td><td>{pct(rep * 100 / r)}</td>
      </tr>)}</tbody>
    </table>
    {name === "Religion" && <p className="bench-note">Unaffiliated includes atheists, agnostics and people who chose “nothing in particular.” Unknown means no answer was available.</p>}
  </section>;
}

export default function ChamberComparison() {
  return <div className="benches">
    {groups.map(group => <Distribution group={group} key={group.name} />)}
  </div>;
}
