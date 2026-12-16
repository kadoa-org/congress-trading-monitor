import { useState } from "react";
import { groups, pct } from "../static/demographics";

// Distribute seats in concentric rows, then fill in angular order from the left.
// Separate paths for highlighted and remaining seats keep the SVG small.
function layout(total) {
  const rows = total === 100 ? 5 : 8;
  const radius = total === 100 ? 8 : 5;
  const weights = Array.from({ length: rows }, (_, i) => 93 + (i * 135) / (rows - 1));
  const sum = weights.reduce((a, b) => a + b);
  let assigned = 0, weight = 0;
  return weights.flatMap((r) => {
    weight += r;
    const count = Math.round(total * weight / sum) - assigned;
    assigned += count;
    return Array.from({ length: count }, (_, i) => {
      const angle = Math.PI * (i + 0.5) / count;
      const x = Math.round(240 - r * Math.cos(angle));
      const y = Math.round(236 - r * Math.sin(angle));
      return { angle, path: `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0` };
    });
  }).sort((a, b) => a.angle - b.angle).map(({ path }) => path);
}

const seats = new Map([100, 262, 270, 271].map(n => [n, layout(n)]));

function Chamber({ count, total, label, benchmark }) {
  const dots = seats.get(total);
  const share = pct(count * 100 / total);
  return <div className="bench" role="img" aria-label={label + ", " + share + ", " + count + " of " + total}>
    <svg viewBox="0 0 480 242" aria-hidden="true">
      <path d={dots.slice(count).join("")} fill="#dce2e8" />
      <path d={dots.slice(0, count).join("")} fill="currentColor" />
    </svg>
    <strong>{share}</strong>
    <span>{benchmark ?? (count + " of " + total)}</span>
  </div>;
}

export default function ChamberComparison() {
  const [religion, setReligion] = useState(2);
  return <div className="benches">
    <div className="bench-head"><span>Democrats</span><span>US public</span><span>Republicans</span></div>
    {[groups[0], ...groups].map(({ rows, base, seats: [d, r] }, i) => {
      const [label, us, left, right] = rows[i === 1 ? religion : 0];
      return <section key={i}>
        <h3>{i === 1 ? <select aria-label="Religious affiliation" value={religion} onChange={e => setReligion(Number(e.target.value))}>
          {rows.map(([title], k) => k === 0 ? null : <option key={title} value={k}>{title}</option>)}
        </select> : label}</h3>
        <div className="bench-row" aria-live="polite">
          <Chamber count={left} total={d} label="Democrats" />
          <Chamber count={us} total={100} label={base} benchmark={["Adults", "Adults", "All ages", "Ages 25+"][i]} />
          <Chamber count={right} total={r} label="Republicans" />
        </div>
      </section>;
    })}
    <p>Each party dot represents one voting member. Each US dot represents 1% of the comparison population.</p>
  </div>;
}
