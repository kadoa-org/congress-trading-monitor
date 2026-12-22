import { useLayoutEffect, useMemo, useRef, useState } from "react";
import data from "../static/congress-vs-sp500.json";
import { ChartCard, DataTable, FilterSelect } from "../kit";
import { ExtLink, fmtInt, HOUSE_FILINGS, Link, SENATE_FILINGS } from "../ui";

// Every stock purchase by a member of Congress since 2014 against the S&P 500 over the year after it. The data is
// built by build_data.py (charts/congress-vs-sp500 in the Data viz project files).
// Colours: party, in the Okabe-Ito hues the other Congress charts use.
const C = { D: "#0072B2", R: "#D55E00", other: "#8a9096" }, TEXT = { D: "#0072B2", R: "#B34E00" };
const INK = "#0b0c0c", MUTED = "#505a5f", GRID = "rgba(0,0,0,0.08)";
const PARTY = { D: "Democrat", R: "Republican", I: "Independent", L: "Libertarian" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const month = (s) => `${MONTHS[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
const signed = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;
const percent = (v) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}%`;
const short = (n) => n.replace(/, Jr\.$/, "").replace(/ [A-Z]\. /g, " ");
const colour = (m) => C[m.party] ?? C.other;
const members = data.list;
const beat = members.filter((m) => m.ex > 0).length;
// Named on the chart where there is room: the most active, the best known, then the furthest out on each side.
const NAMED = ["Michael T. McCaul", "Ro Khanna", "Nancy Pelosi", "Dan Sullivan", "Marie Newman", "Debbie Wasserman Schultz", "Josh Gottheimer", "Marjorie Taylor Greene", "Donald S. Beyer, Jr.", "Tommy Tuberville", "Tony Wied", "Mike Garcia", "Virginia Foxx", "Markwayne Mullin", "Ron Wyden", "Tim Moore", "Daniel S. Goldman", "Mark E. Green"];
const NARROW = new Set(NAMED.slice(0, 6));

function download() {
  const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v);
  const csv = ["member,party,state,chamber,purchases,stocks,return_1y_pct,sp500_1y_pct,difference_points,purchases_beating_sp500_pct,random_low,random_high,first_purchase,last_purchase",
    ...members.map((m) => [m.name, m.party, m.state, m.chamber, m.n, m.stocks, m.ret, m.spy, m.ex, m.beat, m.lo, m.hi, m.first, m.last].map(cell).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv + "\n"], { type: "text/csv" }));
  const a = document.createElement("a"); a.href = url; a.download = "congress-stock-purchases-vs-sp500.csv"; a.click(); URL.revokeObjectURL(url);
}

function useWidth() {
  const ref = useRef(null), [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    setWidth(ref.current.getBoundingClientRect().width);
    const ro = new ResizeObserver((e) => setWidth(e[0].contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

// One dot per member: the average difference from the S&P 500 across, the number of purchases up (log scale). The
// plot is one tab stop; arrow keys step through the members from left to right, Escape closes the card.
function MemberDots({ picked, setPicked }) {
  const [ref, width] = useWidth();
  // A member under the mouse shows first; one chosen by tap, key or name stays when the mouse leaves.
  const [hover, setHover] = useState(null);
  const narrow = width < 640, W = Math.max(300, width), H = narrow ? 520 : 600;
  const P = { l: 44, r: 12, t: 54, b: 48 }, X0 = -30, X1 = 40, Y0 = 9, Y1 = 8000, R = narrow ? 4.5 : 6;
  const x = (v) => P.l + ((v - X0) / (X1 - X0)) * (W - P.l - P.r);
  const y = (v) => H - P.b - (Math.log10(v / Y0) / Math.log10(Y1 / Y0)) * (H - P.t - P.b);
  const pts = useMemo(() => members.map((m) => ({ m, cx: x(m.ex), cy: y(m.n) })).sort((a, b) => a.cx - b.cx || a.cy - b.cy), [width]); // eslint-disable-line react-hooks/exhaustive-deps
  const labels = useMemo(() => {
    if (!width) return [];
    const boxes = [], out = [], h = 16;
    const hits = (b, own) => b.x < 0 || b.x + b.w > W || b.y < P.t || b.y + b.h > H - P.b || (b.x < x(0) + 2 && b.x + b.w > x(0) - 2)
      || boxes.some((o) => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y)
      || pts.some((q) => q !== own && q.cx > b.x - R && q.cx < b.x + b.w + R && q.cy > b.y - 2 && q.cy < b.y + b.h + 2);
    for (const name of NAMED.filter((n) => !narrow || NARROW.has(n))) {
      const p = pts.find((q) => q.m.name === name);
      if (!p) continue;
      const text = short(name), w = text.length * 7.6, g = R + 4;
      const spot = [[p.cx + g, p.cy - 8], [p.cx - g - w, p.cy - 8], [p.cx + g - 2, p.cy - 20], [p.cx + g - 2, p.cy + 4], [p.cx - w - g + 2, p.cy - 20], [p.cx - w - g + 2, p.cy + 4], [p.cx - w / 2, p.cy - 25], [p.cx - w / 2, p.cy + 9]].find(([bx, by]) => !hits({ x: bx, y: by, w, h }, p));
      if (!spot) continue;
      boxes.push({ x: spot[0], y: spot[1], w, h });
      out.push({ p, text, x: spot[0] + (spot[0] < p.cx - w + 1 ? w : spot[0] < p.cx ? w / 2 : 0), y: spot[1] + 13, anchor: spot[0] < p.cx - w + 1 ? "end" : spot[0] < p.cx ? "middle" : "start" });
    }
    return out;
  }, [pts, width]); // eslint-disable-line react-hooks/exhaustive-deps
  const active = pts.find((p) => p.m.id === (hover ?? picked));
  const near = (e, reach) => {
    const box = e.currentTarget.getBoundingClientRect(), px = e.clientX - box.left, py = e.clientY - box.top;
    let best = null, d = reach * reach;
    for (const p of pts) { const q = (p.cx - px) ** 2 + (p.cy - py) ** 2; if (q < d) { d = q; best = p; } }
    return best?.m.id ?? null;
  };
  const onKey = (e) => {
    if (e.key === "Escape") { setHover(null); return setPicked(null); }
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!step) return undefined;
    e.preventDefault();
    const i = pts.findIndex((p) => p.m.id === picked);
    setHover(null);
    return setPicked(pts[i < 0 ? 0 : (i + step + pts.length) % pts.length].m.id);
  };
  const cardW = 280, m = active?.m;
  const left = active && (active.cx + R + 12 + cardW <= W ? active.cx + R + 12 : active.cx - R - 12 - cardW >= 0 ? active.cx - R - 12 - cardW : Math.max(0, (W - cardW) / 2));
  const beside = active && (left > active.cx || left + cardW < active.cx);
  const top = active && (beside ? Math.min(Math.max(active.cy - 60, 0), H - 190) : active.cy > H / 2 ? active.cy - 196 : active.cy + 16);
  const tick = { fontSize: 14, fill: MUTED, style: { fontVariantNumeric: "tabular-nums" } };
  const axis = { fontSize: narrow ? 14 : 16, fontWeight: 700, fill: INK };
  return (
    <div ref={ref} style={{ position: "relative", minHeight: H }}>
      {width > 0 && (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} tabIndex={0} role="img" onKeyDown={onKey}
          onPointerMove={(e) => { if (e.pointerType === "mouse") setHover(near(e, 16)); }}
          onPointerLeave={(e) => { if (e.pointerType === "mouse") setHover(null); }}
          onClick={(e) => setPicked(near(e, 24))}
          aria-label={`One dot for each of ${members.length} members of Congress: how far the stocks they bought were above or below the S&P 500 a year later, and how many purchases they made. ${active ? `${m.name}: ${signed(m.ex)} points, ${m.n} purchases.` : "Use the arrow keys to read each member."}`}>
          <text x={0} y={14} {...axis}>Number of purchases</text>
          {[10, 30, 100, 300, 1000, 3000].map((v) => <g key={v}><line x1={0} x2={W} y1={y(v)} y2={y(v)} stroke={GRID} /><text x={0} y={y(v) - 5} {...tick}>{fmtInt(v)}</text></g>)}
          {(narrow ? [-20, 0, 20, 40] : [-20, -10, 0, 10, 20, 30, 40]).map((v) => <text key={v} x={x(v)} y={H - P.b + 19} textAnchor={v === 40 ? "end" : "middle"} {...tick}>{v === 0 ? "Same" : `${v < 0 ? "−" : "+"}${Math.abs(v)}`}</text>)}
          <line x1={x(0)} x2={x(0)} y1={P.t - 4} y2={H - P.b} stroke={INK} strokeWidth="1.5" />
          <text x={x(0) - 10} y={P.t - 14} textAnchor="end" {...axis}>← Worse</text>
          <text x={x(0) + 10} y={P.t - 14} {...axis}>{narrow ? "Better →" : "Better than the S&P 500 →"}</text>
          <text x={W} y={H - 5} textAnchor="end" {...axis}>{narrow ? "Points above or below the S&P 500" : "Average return after one year, in points above or below the S&P 500"}</text>
          {pts.map((p) => <circle key={p.m.id} cx={p.cx} cy={p.cy} r={R} fill={colour(p.m)} fillOpacity={active && active !== p ? 0.55 : 0.85} stroke="#fff" />)}
          {labels.map((l) => (
            <g key={l.text}>
              <circle cx={l.p.cx} cy={l.p.cy} r={R} fill={colour(l.p.m)} stroke={INK} strokeWidth="1.5" />
              <text x={l.x} y={l.y} textAnchor={l.anchor} fontSize="14" fontWeight="700" fill={INK} stroke="#fff" strokeWidth="4" strokeLinejoin="round" paintOrder="stroke">{l.text}</text>
            </g>
          ))}
          {active && <circle cx={active.cx} cy={active.cy} r={R + 3} fill={colour(m)} stroke={INK} strokeWidth="3" />}
        </svg>
      )}
      {active && (
        <div aria-hidden="true" style={{ position: "absolute", top, left, width: cardW, boxSizing: "border-box", background: "#fff", border: `2px solid ${INK}`, padding: "10px 14px", fontSize: 16, lineHeight: "22px", pointerEvents: "none" }}>
          <b>{m.name}</b><br />
          <span style={{ color: MUTED }}>{PARTY[m.party]}, {m.state}, {m.chamber === "senate" ? "Senate" : "House"}</span>
          <div style={{ fontSize: 24, lineHeight: "32px", fontWeight: 700 }}>{signed(m.ex)} points</div>
          Stocks {percent(m.ret)}, S&amp;P 500 {percent(m.spy)}<br />
          {fmtInt(m.n)} purchases, {m.beat}% beat it<br />
          <span style={{ color: MUTED }}>Random picks: {signed(m.lo)} to {signed(m.hi)}</span>
        </div>
      )}
    </div>
  );
}

// How far each purchase ended from the S&P 500, in 10-point steps: bars for Congress, an outline for random stocks.
function Spread() {
  const [ref, width] = useWidth();
  const narrow = width < 640, W = Math.max(300, width), H = narrow ? 340 : 400, P = { t: 44, b: 48 };
  const n = data.bins.length, bw = W / n, max = 17;
  const y = (v) => H - P.b - (v / max) * (H - P.t - P.b);
  const steps = data.bins.map((b, i) => `${i ? "L" : "M"}${(i * bw).toFixed(1)} ${y(b.random).toFixed(1)}L${((i + 1) * bw).toFixed(1)} ${y(b.random).toFixed(1)}`).join("");
  const axis = { fontSize: narrow ? 14 : 16, fontWeight: 700, fill: INK }, tick = { fontSize: 14, fill: MUTED };
  return (
    <>
      <div className="chart-key"><span><i style={{ background: "#7fb8d8" }} />Bought by members of Congress</span><span><i style={{ background: "none", borderTop: `3px solid ${INK}`, height: 0, borderRadius: 0 }} />Random S&amp;P 500 stocks, same days</span></div>
      <div ref={ref} style={{ minHeight: H }}>
        {width > 0 && (
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Share of purchases by how far the stock ended above or below the S&P 500 after a year. ${data.beat}% of purchases by members of Congress beat the index, and ${data.randomBeat}% of random picks.`}>
            <text x={0} y={14} {...axis}>Share of purchases</text>
            {[5, 10, 15].map((v) => <g key={v}><line x1={0} x2={W} y1={y(v)} y2={y(v)} stroke={GRID} /><text x={0} y={y(v) - 5} {...tick}>{v}%</text></g>)}
            {data.bins.map((b, i) => <rect key={b.from} x={i * bw + 1} width={bw - 2} y={y(b.congress)} height={H - P.b - y(b.congress)} fill="#7fb8d8" />)}
            <path d={steps} fill="none" stroke={INK} strokeWidth="2" />
            <line x1={W / 2} x2={W / 2} y1={P.t - 20} y2={H - P.b} stroke={INK} strokeWidth="1.5" strokeDasharray="4 4" />
            <text x={W / 2 + 10} y={P.t - 10} {...axis}>{data.beat}% beat {narrow ? "it" : "the S&P 500"}</text>
            {[-100, -50, 0, 50, 100].map((v) => <text key={v} x={((v + 100) / 200) * W} y={H - P.b + 19} textAnchor={v === -100 ? "start" : v === 100 ? "end" : "middle"} {...tick}>{v === 0 ? "Same" : `${v < 0 ? "−" : "+"}${Math.abs(v)}${v === 100 && !narrow ? " or more" : ""}`}</text>)}
            <text x={W} y={H - 5} textAnchor="end" {...axis}>{narrow ? "Points above or below the S&P 500" : "Return after one year, in points above or below the S&P 500"}</text>
          </svg>
        )}
      </div>
    </>
  );
}

export default function CongressVsMarket() {
  const [picked, setPicked] = useState(null);
  const [sort, setSort] = useState({ key: "ex", dir: "desc" });
  const onSort = (key) => setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" }));
  const rows = useMemo(() => [...members].sort((a, b) => (a[sort.key] < b[sort.key] ? -1 : a[sort.key] > b[sort.key] ? 1 : 0) * (sort.dir === "asc" ? 1 : -1)), [sort]);
  const byName = useMemo(() => [...members].sort((a, b) => a.name.localeCompare(b.name)), []);
  const span = `Purchases from ${month(data.first)} to ${month(data.last)}`;
  const rest = data.checks.withoutTop2;
  return (
    <>
      <h1 className="dk-h1">Stocks bought by Congress did no better than the S&amp;P 500</h1>
      <p className="govuk-body-l">We followed {fmtInt(data.purchases)} stock purchases by members of Congress for a year each. The stocks returned {data.stock}% on average, and the S&amp;P 500 {data.market}% over the same days.</p>
      <ChartCard
        id="vs-members-title"
        title={`${beat} of ${members.length} members beat the S&P 500 on average`}
        description={`Members with at least ${data.minPurchases} stock purchases. The average one-year return of the stocks they bought, minus the S&P 500's over the same days.`}
        date={span}
        tabs={[
          {
            label: "Chart",
            content: (
              <>
                <FilterSelect label="Find a member" className="[&>select]:max-w-full" value={picked ?? ""} onChange={(v) => setPicked(v || null)} options={[["", "Choose a member"], ...byName.map((m) => [m.id, `${m.name} (${m.party}-${m.state})`])]} />
                <p className="mt-3 mb-2 text-[16px]" style={{ color: MUTED }}>Hover over a dot, tap it or use the arrow keys to see the member. <b style={{ color: TEXT.D }}>Democrats</b>, <b style={{ color: TEXT.R }}>Republicans</b>, <b>others in grey</b>.</p>
                <MemberDots picked={picked} setPicked={setPicked} />
              </>
            ),
          },
          {
            label: "Tabular data", short: "Tabular", scroll: true,
            content: (
              <DataTable rows={rows} rowKey={(m) => m.id} sort={sort} onSort={onSort} columns={[
                { key: "name", header: "Member", sortable: true, render: (m) => <><Link to={`/filer/${encodeURIComponent(m.id)}`}>{m.name}</Link> <span style={{ color: MUTED }}>{m.party}-{m.state}</span></> },
                { key: "n", header: "Purchases", align: "right", sortable: true, render: (m) => fmtInt(m.n) },
                { key: "ret", header: "Stocks", align: "right", sortable: true, hideBelow: "sm", render: (m) => percent(m.ret) },
                { key: "spy", header: "S&P 500", align: "right", sortable: true, hideBelow: "sm", render: (m) => percent(m.spy) },
                { key: "ex", header: "Difference, points", align: "right", sortable: true, render: (m) => signed(m.ex) },
              ]} />
            ),
          },
          { label: "Download", content: <><p className="govuk-body">All {members.length} members as a CSV, with their purchases, returns and the range that random picks gave.</p><button type="button" className="govuk-button govuk-button--secondary" onClick={download}>Download CSV</button></> },
        ]}
      />
      <ChartCard
        id="vs-spread-title"
        title="Random S&P 500 stocks would have done about the same"
        description={`${data.beat}% of the purchases beat the index after a year. Of random S&P 500 stocks bought on the same days, ${data.randomBeat}% did.`}
        date={span}
        tabs={[
          { label: "Chart", content: <Spread /> },
          {
            label: "Tabular data", short: "Tabular", scroll: true,
            content: <DataTable rows={data.bins} rowKey={(b) => b.from} columns={[
              { key: "from", header: "Points against the S&P 500", render: (b) => (b.from === -100 ? "−90 or less" : b.from === 90 ? "+90 or more" : `${b.from < 0 ? "−" : ""}${Math.abs(b.from)} to ${b.from + 10 < 0 ? "−" : ""}${Math.abs(b.from + 10)}`) },
              { key: "congress", header: "Congress", align: "right", render: (b) => `${b.congress.toFixed(1)}%` },
              { key: "random", header: "Random picks", align: "right", render: (b) => `${b.random.toFixed(1)}%` },
            ]} />,
          },
        ]}
      />
      <ChartCard
        id="vs-copy-title"
        title="Counted from the filing date, the result is about the same"
        description="Average return of the stocks, against the S&P 500, counted from the day of the purchase and from the day the public could see it."
        date={span}
      >
        <DataTable
          rows={data.horizons.flatMap((h) => [["trade", "Purchase"], ["public", "Filing"]].map(([k, from]) => ({ key: h.key + k, label: h.label, from, ...h[k] })))}
          rowKey={(r) => r.key}
          columns={[
            { key: "label", header: "After", render: (r) => <span className="whitespace-nowrap">{r.label}</span> },
            { key: "from", header: "Counted from", render: (r) => r.from },
            { key: "stock", header: "Stocks", align: "right", render: (r) => percent(r.stock) },
            { key: "market", header: "S&P 500", align: "right", render: (r) => percent(r.market) },
            { key: "beat", header: "Beat the S&P 500", align: "right", hideBelow: "sm", render: (r) => `${Math.round(r.beat)}%` },
          ]}
        />
      </ChartCard>
      <section className="insight-about">
        <h2>About the data</h2>
        <ul>
          <li>These are purchases of single US-listed stocks, by members or their spouses and dependent children. Funds, bonds and options are left out, which leaves out many of Nancy Pelosi&apos;s trades.</li>
          <li>Each purchase counts once, whatever its size, because filings give only a value range. Weighted by the middle of that range, the stocks beat the index by {data.weighted} points, which a few members with large purchases explain and which is within the range of chance.</li>
          <li>Returns run from the close on the day of the purchase to the close a year later, with dividends, whether or not the member had sold. The S&amp;P 500 is the SPY fund.</li>
          <li>{fmtInt(data.allPurchases - data.purchases)} of {fmtInt(data.allPurchases)} purchases have no usable price, mostly companies since bought or closed.</li>
          <li>House paper filings since 2025 come from an <ExtLink href="https://huggingface.co/datasets/austin-starks/congressional-stock-trades">independent open dataset</ExtLink>. About 1,900 older ones are left out. The full independent dataset, which includes them, gives the same picture: 14.6% for the stocks and 15.1% for the index over 54,568 purchases.</li>
          <li>For the random picks, we swapped each stock for a random member of the S&amp;P 500 on that day. {data.above + data.below} of the {members.length} members fell outside the range that 95% of their random picks gave, {data.above} above and {data.below} below.</li>
          <li>Michael McCaul and Ro Khanna made a third of the purchases. Without them, the stocks beat the index by {rest.excess} points.</li>
          <li>An average says nothing about whether any one trade used inside information.</li>
          <li>Sources: <ExtLink href={HOUSE_FILINGS}>House</ExtLink> and <ExtLink href={SENATE_FILINGS}>Senate</ExtLink> filings, Yahoo Finance prices to 21 December 2026, <ExtLink href="https://github.com/fja05680/sp500">S&amp;P 500 membership by date</ExtLink>.</li>
        </ul>
      </section>
    </>
  );
}
