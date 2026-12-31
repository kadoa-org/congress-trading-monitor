import { useLayoutEffect, useRef, useState } from "react";
import data from "../static/trump-stocks-2026.json";
import { ChartCard, DataTable, FilterSelect, KeyFigures } from "../kit";
import { ExtLink, fmtInt, Link } from "../ui";

// Trump's 2026 trading year, from this site's record of his 278-T reports and the holdings in his 278e annual report.
// Built by build_data.py (charts/trump-stocks-2026/year in the Data viz project files), which explains the method.
// Dollar amounts are in millions: `est` is the median of random draws inside the filed value ranges, `lo` to `hi`
// hold 90% of them, and `held` is the result had the accounts not traded.
const GAIN = "#0072B2", LOSS = "#D55E00", BUY = "#009E73", SELL = "#D55E00", GREY = "#8a9096", PALE = "#a9cbe2", INK = "#0b0c0c", MUTED = "#505a5f", GRID = "rgba(0,0,0,0.1)";
const ANNUAL = "https://extapps2.oge.gov/201/Presiden.nsf/PAS+Index/69AEAA9D7455ACD585258E27002DDEE1/$FILE/Donald-J-Trump-2026-278ANNUAL.pdf";
const OGE = "https://www.oge.gov/Web/OGE.nsf/Officials%20Individual%20Disclosures%20Search%20Collection?OpenForm";
const MANAGED = "https://www.fortune.com/2026/05/15/trump-stock-trades-brokerage-iran-war-ai-big-tech-market-moving/";
const { total, months, mix, big, own } = data;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (s) => `${+s.slice(8)} ${MONTHS[+s.slice(5, 7) - 1]}`;
const dayYear = (s) => `${day(s)} ${s.slice(0, 4)}`;
const monthName = (s) => MONTHS[+s.slice(5, 7) - 1];
const sign = (v) => (v < 0 ? "−" : "+");
// Whole millions, with one decimal below one million so a small loss does not read as zero, and billions above that.
const size = (v) => { const a = Math.abs(v); return a >= 999.5 ? `$${(a / 1000).toFixed(1)}B` : `$${a < 0.95 ? a.toFixed(1) : Math.round(a)}M`; };
const money = (v) => (v === 0 ? "$0" : `${sign(v)}${size(v)}`);
const span = (s) => `${money(s.lo)} to ${money(s.hi)}`;
const range = (lo, hi) => `$${Math.round(lo)}M to ${size(hi)}`;
const held = (s) => `$${s.low < 1e6 ? (s.low / 1e6).toFixed(1) : Math.round(s.low / 1e6)}M to $${s.high < 1e6 ? (s.high / 1e6).toFixed(1) : Math.round(s.high / 1e6)}M`;
const ts = (s) => Date.parse(`${s}T00:00:00Z`);
const outside = own.reduce((a, o) => a + o.est, 0);

function save(name, rows) {
  const url = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n") + "\n"], { type: "text/csv" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}
const downloadTab = (text, name, rows) => ({ label: "Download", content: <><p className="govuk-body">{text}</p><button type="button" className="govuk-button govuk-button--secondary" onClick={() => save(name, rows())}>Download CSV</button></> });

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

// One item at a time across a chart: the mouse shows it, a tap or the arrow keys keep it, Escape closes it.
// `find` turns a position inside the chart into an item's index, or null.
function usePick(count, find, start = 0) {
  const [picked, setPicked] = useState(null), [hover, setHover] = useState(null);
  const at = (e) => { const b = e.currentTarget.getBoundingClientRect(); return find(e.clientX - b.left, e.clientY - b.top); };
  return [hover ?? picked, {
    tabIndex: 0,
    onPointerMove: (e) => { if (e.pointerType === "mouse") setHover(at(e)); },
    onPointerLeave: (e) => { if (e.pointerType === "mouse") setHover(null); },
    onClick: (e) => { const i = at(e); setPicked((p) => (p === i ? null : i)); },
    onKeyDown: (e) => {
      if (e.key === "Escape") { setHover(null); return setPicked(null); }
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return undefined;
      e.preventDefault(); setHover(null);
      return setPicked((p) => (p == null ? start : (p + step + count) % count));
    },
  }];
}

const Hint = ({ children }) => <p className="mt-0 mb-3 text-[16px]" style={{ color: MUTED }}>{children}</p>;
const Card = ({ left, top, width, children }) => (
  <div aria-hidden="true" style={{ position: "absolute", top, left, width, boxSizing: "border-box", background: "#fff", border: `2px solid ${INK}`, padding: "10px 14px", fontSize: 16, lineHeight: "22px", pointerEvents: "none", zIndex: 1 }}>{children}</div>
);
const Big = ({ children }) => <div style={{ fontSize: 24, lineHeight: "32px", fontWeight: 700 }}>{children}</div>;
const Muted = ({ children }) => <span style={{ color: MUTED }}>{children}</span>;

// The year day by day: his stocks, and the same money in the S&P 500.
function Year() {
  const { path } = data, [ref, width] = useWidth();
  const narrow = width < 640, W = Math.max(280, width), H = narrow ? 300 : 360, P = { l: 66, r: 70, t: 14, b: 30 };
  const Y0 = -70, Y1 = 130, x0 = ts(path[0][0]), x1 = ts(path.at(-1)[0]);
  const x = (d) => P.l + ((ts(d) - x0) / (x1 - x0)) * (W - P.l - P.r), y = (v) => P.t + ((Y1 - v) / (Y1 - Y0)) * (H - P.t - P.b);
  const [at, handlers] = usePick(path.length, (px) => {
    const t = x0 + ((px - P.l) / (W - P.l - P.r)) * (x1 - x0);
    return path.reduce((a, p, i) => (Math.abs(ts(p[0]) - t) < Math.abs(ts(path[a][0]) - t) ? i : a), 0);
  }, path.length - 1);
  const p = at == null ? null : path[at], end = path.at(-1), cardW = 230;
  const line = (k) => path.map((q, i) => `${i ? "L" : "M"}${x(q[0]).toFixed(1)} ${y(q[k]).toFixed(1)}`).join("");
  return (
    <div ref={ref} style={{ position: "relative", minHeight: H }}>
      {width > 0 && (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" {...handlers} style={{ display: "block", touchAction: "pan-y" }}
          aria-label={p ? `${dayYear(p[0])}: his stocks ${money(p[1])}, the S&P 500 ${money(p[2])}.` : `Estimated gain or loss on his stocks in 2026, ending at ${money(end[1])}. The same money in the S&P 500 ends at ${money(end[2])}. Use the arrow keys to read each day.`}>
          {[-50, 0, 50, 100].map((v) => <g key={v}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke={v ? GRID : INK} /><text x={P.l - 8} y={y(v) + 5} textAnchor="end" fontSize="14" fill={MUTED}>{money(v)}</text></g>)}
          {MONTHS.map((m, i) => (narrow ? i % 3 === 0 : true) && <text key={m} x={x(`2026-${String(i + 1).padStart(2, "0")}-01`)} y={H - 8} textAnchor="middle" fontSize="14" fill={MUTED}>{m.slice(0, 3)}</text>)}
          <path d={line(2)} fill="none" stroke={GREY} strokeWidth="2" />
          <path d={line(1)} fill="none" stroke={GAIN} strokeWidth="2.5" />
          <text x={W - P.r + 6} y={y(end[1]) - 2} fontSize="16" fill={INK}>{money(end[1])}</text>
          <text x={W - P.r + 6} y={y(end[2]) + 16} fontSize="16" fill={MUTED}>{money(end[2])}</text>
          {p && <><line x1={x(p[0])} x2={x(p[0])} y1={P.t} y2={H - P.b} stroke={INK} strokeOpacity="0.5" /><circle cx={x(p[0])} cy={y(p[2])} r="4.5" fill={GREY} stroke="#fff" strokeWidth="1.5" /><circle cx={x(p[0])} cy={y(p[1])} r="5" fill={GAIN} stroke="#fff" strokeWidth="1.5" /></>}
        </svg>
      )}
      {p && <Card width={cardW} top={y(p[1]) > H / 2 ? P.t : H - P.b - 112} left={x(p[0]) > W / 2 ? Math.max(0, x(p[0]) - cardW - 14) : Math.min(W - cardW, x(p[0]) + 14)}><b>{dayYear(p[0])}</b><Big>{money(p[1])}</Big><Muted>S&amp;P 500: {money(p[2])}</Muted></Card>}
    </div>
  );
}

// Company marks in public/logos, drawn at an even visual size: [width, height] in pixels on desktop.
const LOGOS = { AAPL: [22, 27], META: [32, 22], AVGO: [26, 26], AMZN: [26, 26], TSLA: [26, 26], MSFT: [23, 23], GOOGL: [24, 24], NVDA: [33, 33], MU: [30, 30], AMD: [33, 33], DELL: [28, 28], CSCO: [32, 32], CVX: [29, 29], CRM: [32, 32], ORCL: [30, 30], NFLX: [26, 26], FIS: [25, 25] };
const logo = (t) => `${import.meta.env.BASE_URL}logos/${t}.${["MU", "CVX", "FIS"].includes(t) ? "png" : "svg"}`;

// One bar per stock with the likely range as a line.
function Bars({ stocks }) {
  const [ref, width] = useWidth();
  // On phones the name sits above its bar, so the bars keep the full width.
  const narrow = width < 640, W = Math.max(280, width), ROW = narrow ? 58 : stocks.length > 8 ? 40 : 48, TOP = 30, BAR = 26, H = TOP + stocks.length * ROW + 6;
  // The longest ranges reach the ends of the scale, with room outside them for the value.
  const X0 = narrow ? 0 : 150, PAD = 66, MIN = Math.min(...stocks.map((s) => s.lo)), MAX = Math.max(...stocks.map((s) => s.hi));
  const x = (v) => X0 + PAD + ((v - MIN) / (MAX - MIN)) * (W - X0 - 2 * PAD);
  const top = (i) => TOP + i * ROW + (narrow ? 24 : (ROW - BAR) / 2);
  const [at, handlers] = usePick(stocks.length, (_, py) => { const i = Math.floor((py - TOP) / ROW); return i >= 0 && i < stocks.length ? i : null; });
  const active = at == null ? null : stocks[at], cardW = 270, cardH = 172;
  // The card goes on the empty side of zero, beside the row; on phones it goes above or below the row.
  const left = !active ? 0 : narrow ? Math.max(0, (W - cardW) / 2) : active.est < 0 ? Math.min(x(0) + 40, W - cardW) : Math.max(X0, x(0) - 40 - cardW);
  const cardTop = !active ? 0 : narrow ? (at < stocks.length / 2 ? top(at) + BAR + 10 : top(at) - 34 - cardH) : Math.min(Math.max(top(at) + BAR / 2 - cardH / 2, 0), H - cardH);
  return (
    <div ref={ref} style={{ position: "relative", minHeight: H }}>
      {width > 0 && (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" {...handlers} style={{ display: "block" }}
          aria-label={active ? `${active.name}: ${money(active.est)}, likely range ${span(active)}.` : `Estimated gain or loss in 2026: ${stocks.map((s) => `${s.name} ${money(s.est)}`).join(", ")}. Use the arrow keys to read each stock.`}>
          {[-10, 0, 10].map((v) => (
            <g key={v}>
              <line x1={x(v)} x2={x(v)} y1={22} y2={H} stroke={v ? GRID : INK} strokeWidth={v ? 1 : 1.5} />
              <text x={x(v)} y={14} textAnchor="middle" fontSize="14" fill={MUTED}>{money(v)}</text>
            </g>
          ))}
          {stocks.map((s, i) => {
            const y = top(i), mid = y + BAR / 2, a = x(s.lo), b = x(s.hi), mark = LOGOS[s.ticker], k = narrow ? 0.72 : 1, line = `M${a} ${mid}H${b}M${a} ${mid - 6}V${mid + 6}M${b} ${mid - 6}V${mid + 6}`;
            return (
              <g key={s.ticker}>
                {mark && <image href={logo(s.ticker)} x={(narrow ? 12 : 17) - (mark[0] * k) / 2} y={(narrow ? y - 13 : mid) - (mark[1] * k) / 2} width={mark[0] * k} height={mark[1] * k} />}
                <text x={!mark ? 0 : narrow ? 30 : 44} y={narrow ? y - 7 : mid + 5} fontSize="16" fill={INK} stroke="#fff" strokeWidth="4" strokeLinejoin="round" paintOrder="stroke">{s.name}</text>
                <rect x={Math.min(x(0), x(s.est))} y={y} width={Math.abs(x(s.est) - x(0))} height={BAR} fill={s.est < 0 ? LOSS : GAIN} stroke={at === i ? INK : "none"} strokeWidth="3" />
                <path d={line} fill="none" stroke="#fff" strokeWidth="4.5" />
                <path d={line} fill="none" stroke={INK} strokeWidth="1.5" />
                <text x={s.est < 0 ? a - 8 : b + 8} y={mid + 5} textAnchor={s.est < 0 ? "end" : "start"} fontSize="16" fill={INK}>{money(s.est)}</text>
              </g>
            );
          })}
        </svg>
      )}
      {active && (
        <Card width={cardW} top={cardTop} left={left}>
          <b>{active.name}</b> <Muted>{active.ticker}</Muted>
          <Big>{money(active.est)}</Big>
          Likely range {span(active)}<br />
          Held {held(active)}<br />
          {active.trades} trades reported since<br />
          <Muted>Without them: {money(active.held)}</Muted>
        </Card>
      )}
    </div>
  );
}

// Purchases and sales per month, side by side.
function Months() {
  const [ref, width] = useWidth();
  const narrow = width < 640, W = Math.max(280, width), H = narrow ? 280 : 340, L = 60, T = 14, B = 30, YMAX = 250;
  const gw = (W - L) / months.length, bw = gw * 0.38, y = (v) => T + (1 - v / YMAX) * (H - T - B);
  const [at, handlers] = usePick(months.length, (px) => { const i = Math.floor((px - L) / gw); return i >= 0 && i < months.length ? i : null; });
  const m = at == null ? null : months[at], cardW = 262;
  return (
    <div ref={ref} style={{ position: "relative", minHeight: H }}>
      {width > 0 && (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" {...handlers} style={{ display: "block" }}
          aria-label={m ? `${monthName(m.month)}: purchases about ${size(m.buy.mid)}, sales about ${size(m.sale.mid)}.` : `Estimated purchases and sales per month: ${months.map((q) => `${monthName(q.month)} ${size(q.buy.mid)} and ${size(q.sale.mid)}`).join(", ")}. Use the arrow keys to read each month.`}>
          {[0, 100, 200].map((v) => <g key={v}><line x1={L} x2={W} y1={y(v)} y2={y(v)} stroke={v ? GRID : INK} /><text x={L - 8} y={y(v) + 5} textAnchor="end" fontSize="14" fill={MUTED}>{v ? size(v) : "$0"}</text></g>)}
          {months.map((q, i) => {
            const cx = L + (i + 0.5) * gw;
            return (
              <g key={q.month}>
                {at === i && <rect x={cx - gw / 2} y={T} width={gw} height={H - T - B} fill="rgba(0,0,0,0.06)" />}
                <rect x={cx - bw - 1} y={y(q.buy.mid)} width={bw} height={y(0) - y(q.buy.mid)} fill={BUY} />
                <rect x={cx + 1} y={y(q.sale.mid)} width={bw} height={y(0) - y(q.sale.mid)} fill={SELL} />
                <text x={cx} y={H - 8} textAnchor="middle" fontSize="14" fill={MUTED}>{narrow ? monthName(q.month)[0] : monthName(q.month).slice(0, 3)}</text>
              </g>
            );
          })}
        </svg>
      )}
      {m && (
        <Card width={cardW} top={T} left={L + (at + 0.5) * gw > W / 2 ? Math.max(0, L + at * gw - cardW - 6) : Math.min(W - cardW, L + (at + 1) * gw + 6)}>
          <b>{monthName(m.month)}</b><br />
          {fmtInt(m.buy.n)} purchases, about {size(m.buy.mid)}<br /><Muted>{range(m.buy.low, m.buy.high)}</Muted><br />
          {fmtInt(m.sale.n)} sales, about {size(m.sale.mid)}<br /><Muted>{range(m.sale.low, m.sale.high)}</Muted>
        </Card>
      )}
    </div>
  );
}

const over5 = (t) => t.low > 5e6;
const tradeSize = (t) => (over5(t) ? "$5M to $25M" : "$1M to $5M");
// One company's daily price with its trades over $1 million: triangles up for purchases, down for sales.
function Swap({ stock }) {
  const [ref, width] = useWidth();
  const W = Math.max(260, width), H = 220, P = { l: 46, r: 14, t: 14, b: 28 }, { prices, trades } = stock;
  const v = prices.map((p) => p[1]), step = 100, lo = Math.floor(Math.min(...v) / 50) * 50, hi = Math.ceil(Math.max(...v) / 50) * 50;
  const x0 = ts(prices[0][0]), x1 = ts(prices.at(-1)[0]), x = (d) => P.l + ((ts(d) - x0) / (x1 - x0)) * (W - P.l - P.r), y = (p) => P.t + ((hi - p) / (hi - lo)) * (H - P.t - P.b);
  const price = (d) => prices.filter((p) => p[0] <= d).at(-1)[1];
  const [at, handlers] = usePick(trades.length, (px) => { const i = trades.reduce((a, t, k) => (Math.abs(x(t.date) - px) < Math.abs(x(trades[a].date) - px) ? k : a), 0); return Math.abs(x(trades[i].date) - px) < 30 ? i : null; });
  const t = at == null ? null : trades[at], cardW = 200;
  const ticks = []; for (let k = Math.ceil(lo / step) * step; k <= hi; k += step) ticks.push(k);
  return (
    <figure className="m-0 mb-5">
      <figcaption className="mb-1 text-[16px]"><Link to={`/ticker/${stock.ticker}`}>{stock.name}</Link></figcaption>
      <div ref={ref} style={{ position: "relative", minHeight: H }}>
        {width > 0 && (
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" {...handlers} style={{ display: "block" }}
            aria-label={t ? `${day(t.date)}: ${t.buy ? "purchase" : "sale"} of ${tradeSize(t)} at about $${Math.round(price(t.date))} a share.` : `${stock.name} share price in 2026 with ${trades.length} trades over $1 million. Use the arrow keys to read each trade.`}>
            {ticks.map((k) => <g key={k}><line x1={P.l} x2={W - P.r} y1={y(k)} y2={y(k)} stroke={GRID} /><text x={P.l - 8} y={y(k) + 5} textAnchor="end" fontSize="14" fill={MUTED}>${k}</text></g>)}
            {[0, 3, 6, 9].map((i) => <text key={i} x={x(`2026-${String(i + 1).padStart(2, "0")}-01`)} y={H - 7} textAnchor={i ? "middle" : "start"} fontSize="14" fill={MUTED}>{MONTHS[i].slice(0, 3)}</text>)}
            <path d={prices.map((p, i) => `${i ? "L" : "M"}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join("")} fill="none" stroke={MUTED} strokeWidth="1.5" />
            {trades.map((q, i) => {
              const cx = x(q.date), cy = y(price(q.date)), r = over5(q) ? 10 : 6, d = q.buy ? 1 : -1;
              return <polygon key={i} points={`${cx},${cy - d * r} ${cx - r},${cy + d * r * 0.8} ${cx + r},${cy + d * r * 0.8}`} fill={q.buy ? BUY : SELL} stroke={at === i ? INK : "#fff"} strokeWidth={at === i ? 2.5 : 1.5} />;
            })}
          </svg>
        )}
        {t && <Card width={cardW} top={y(price(t.date)) > H / 2 ? 0 : H - P.b - 90} left={x(t.date) > W / 2 ? Math.max(0, x(t.date) - cardW - 14) : Math.min(W - cardW, x(t.date) + 14)}><b>{day(t.date)}</b><br />{t.buy ? "Bought" : "Sold"} {tradeSize(t)}<br /><Muted>Share price: ${Math.round(price(t.date))}</Muted></Card>}
      </div>
    </figure>
  );
}

const KIND = { stock: "Single stocks", bond: "Bonds", fund: "Funds", cash: "Cash" };
// What each part of the report adds up to: solid to the lowest possible total, pale to the highest. Cash has no highest
// total, so its pale part fades out.
function Mix() {
  const [ref, width] = useWidth();
  // On phones the name and the amounts sit above the bar.
  const narrow = width < 640, W = Math.max(280, width), ROW = narrow ? 62 : 46, TOP = 28, BAR = 26, H = TOP + mix.length * ROW + 6, X0 = narrow ? 0 : 120, MAX = Math.max(...mix.map((m) => m.high));
  const x = (v) => X0 + (v / MAX) * (W - X0 - (narrow ? 8 : 130));
  const text = (m) => (m.open ? `${size(m.low)} or more` : range(m.low, m.high));
  return (
    <div ref={ref} style={{ minHeight: H }}>
      {width > 0 && (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" style={{ display: "block" }} aria-label={mix.map((m) => `${KIND[m.kind]}: ${text(m)}`).join(", ")}>
          <defs><linearGradient id="trump-mix-open"><stop offset="0.2" stopColor={PALE} /><stop offset="1" stopColor={PALE} stopOpacity="0" /></linearGradient></defs>
          {[0, 500, 1000].map((v) => <g key={v}><line x1={x(v)} x2={x(v)} y1={20} y2={H} stroke={v ? GRID : INK} strokeWidth={v ? 1 : 1.5} /><text x={x(v)} y={14} textAnchor={v || !narrow ? "middle" : "start"} fontSize="14" fill={MUTED}>{v ? size(v) : "$0"}</text></g>)}
          {mix.map((m, i) => {
            const y = TOP + i * ROW + (narrow ? 28 : (ROW - BAR) / 2), halo = { fontSize: 16, fill: INK, stroke: "#fff", strokeWidth: 4, strokeLinejoin: "round", paintOrder: "stroke" };
            return (
              <g key={m.kind}>
                <text x={narrow ? 6 : 0} y={narrow ? y - 7 : y + 18} {...halo}>{KIND[m.kind]}</text>
                <rect x={x(m.low)} y={y} width={x(m.high) - x(m.low)} height={BAR} fill={m.open ? "url(#trump-mix-open)" : PALE} />
                <rect x={x(0)} y={y} width={x(m.low) - x(0)} height={BAR} fill={GAIN} />
                <text x={narrow ? W : x(m.high) + 10} y={narrow ? y - 7 : y + 18} textAnchor={narrow ? "end" : "start"} {...halo}>{text(m)}</text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

// His stocks beside the two large assets outside the accounts, on one scale.
const compare = [{ name: "Stocks in his accounts", est: total.est }, ...own];
function Outside() {
  const [ref, width] = useWidth();
  const narrow = width < 640, W = Math.max(280, width), ROW = narrow ? 78 : 92, TOP = 28, BAR = 28, H = TOP + compare.length * ROW, X0 = narrow ? 0 : 190, MIN = -2400, MAX = narrow ? 850 : 400;
  const x = (v) => X0 + ((v - MIN) / (MAX - MIN)) * (W - X0);
  return (
    <div ref={ref} style={{ minHeight: H }}>
      {width > 0 && (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" style={{ display: "block" }} aria-label={compare.map((c) => `${c.name}: ${money(c.est)}`).join(", ")}>
          {[-2000, -1000, 0].map((v) => <g key={v}><line x1={x(v)} x2={x(v)} y1={20} y2={H} stroke={v ? GRID : INK} /><text x={x(v)} y={14} textAnchor="middle" fontSize="14" fill={MUTED}>{v ? `−$${-v / 1000}B` : "$0"}</text></g>)}
          {compare.map((c, i) => {
            const y = TOP + i * ROW + (narrow ? 34 : 32), up = c.est > 0;
            return (
              <g key={c.name}>
                <text x={0} y={narrow ? y - 7 : y + 19} fontSize="16" fill={INK}>{c.name}</text>
                <rect x={Math.min(x(0), x(c.est))} y={y} width={Math.max(2, Math.abs(x(c.est) - x(0)))} height={BAR} fill={up ? GAIN : LOSS} />
                <text x={up ? x(c.est) + 6 : x(c.est) + 10} y={y + 19} fontSize="16" fill={up ? INK : "#fff"}>{money(c.est)}</text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

const Swatch = ({ color, children }) => <span><i style={{ background: color }} />{children}</span>;
const VIEWS = [["extremes", "Largest gains and losses"], ["largest", "Eight largest holdings"]];

export default function TrumpStocks() {
  const [view, setView] = useState("extremes"), stocks = data[view];
  const period = `${dayYear(data.from)} to ${dayYear(data.to)}`, traded = `January to ${day(data.tradesTo)} 2026`;
  const swaps = big.flatMap((b) => b.trades.map((t) => ({ ...t, ticker: b.ticker, name: b.name, price: b.prices.filter((p) => p[0] <= t.date).at(-1)[1] })));
  return (
    <>
      <h1 className="dk-h1">Trump&apos;s 2026 trading year</h1>
      <p className="govuk-body-l">
        The stocks in his accounts gained an estimated {size(total.est).replace("M", " million")}, close to what the S&amp;P 500 would have made. His Trump Media shares and World Liberty tokens lost {size(outside).replace("B", " billion")}.
      </p>
      <p className="govuk-body">
        Outside managers run the accounts, according to the Trump Organization (<ExtLink href={MANAGED}>Fortune</ExtLink>). See also <Link to="/insights/trump-trades">how his trading compares with Congress</Link> and <Link to="/insights/trump-nvidia">his Nvidia trades</Link>.
      </p>
      <KeyFigures title={null} items={[
        { label: "Stocks in his accounts", value: money(total.est), note: `Likely ${size(total.lo)} to ${size(total.hi)}` },
        { label: "Trades reported", value: fmtInt(data.trades), note: `To ${day(data.tradesTo)}` },
        { label: "Companies traded", value: fmtInt(data.companies), note: `${fmtInt(data.stockTrades)} stock trades` },
        { label: "Trump Media and World Liberty", value: money(outside), note: "If he sold none" },
      ]} />
      <ChartCard
        id="trump-year-title" title="Estimated gain or loss on all the stocks in his accounts"
        description={`The grey line puts the same money in and out of the S&P 500 on the same days. Without any trades, his stocks would have gained about ${size(total.still)}.`} date={period}
        tabs={[
          { label: "Chart", content: <><div className="chart-key"><Swatch color={GAIN}>His stocks</Swatch><Swatch color={GREY}>S&amp;P 500</Swatch></div><Hint>Hover over the chart, tap it or use the arrow keys for each day.</Hint><Year /></> },
          { label: "Tabular data", short: "Tabular", scroll: true, content: <DataTable rows={data.path.filter((p, i, a) => i === a.length - 1 || a[i + 1][0].slice(0, 7) !== p[0].slice(0, 7)).slice(1)} rowKey={(r) => r[0]} columns={[{ key: "d", header: "Date", render: (r) => day(r[0]) }, { key: "a", header: "His stocks", align: "right", render: (r) => money(r[1]) }, { key: "b", header: "S&P 500", align: "right", render: (r) => money(r[2]) }]} /> },
          downloadTab("Every trading day as a CSV, in millions of dollars.", "trump-stocks-2026-by-day.csv", () => [["date", "his_stocks_usd_m", "sp500_usd_m"], ...data.path]),
        ]}
      />
      <ChartCard
        id="trump-stocks-title" title="Estimated gain or loss by company"
        description="Counts what he held at the end of 2025 and every trade reported since." date={period}
        tabs={[
          {
            label: "Chart",
            content: (
              <>
                <FilterSelect label="Stocks shown" options={VIEWS} value={view} onChange={setView} />
                <div className="chart-key mt-4">
                  <Swatch color={GAIN}>Gain</Swatch><Swatch color={LOSS}>Loss</Swatch>
                  <span><svg width="26" height="12" aria-hidden="true"><path d="M1 6H25M1 1V11M25 1V11" stroke={INK} strokeWidth="1.5" fill="none" /></svg>Likely range</span>
                </div>
                <Hint>Hover over a stock, tap it or use the arrow keys for details.</Hint>
                <Bars key={view} stocks={stocks} />
              </>
            ),
          },
          {
            label: "Tabular data", short: "Tabular", scroll: true,
            content: (
              <DataTable rows={stocks} rowKey={(s) => s.ticker} columns={[
                { key: "name", header: "Company", render: (s) => <Link to={`/ticker/${encodeURIComponent(s.ticker)}`}>{s.name}</Link> },
                { key: "low", header: "Held at end of 2025", align: "right", hideBelow: "sm", render: held },
                { key: "trades", header: "Trades", align: "right", hideBelow: "sm", render: (s) => s.trades },
                { key: "est", header: "Estimate", align: "right", render: (s) => money(s.est) },
                { key: "range", header: "Likely range", align: "right", render: (s) => <><span className="whitespace-nowrap">{money(s.lo)} to</span> <span className="whitespace-nowrap">{money(s.hi)}</span></> },
                { key: "held", header: "If no trades", align: "right", hideBelow: "sm", render: (s) => money(s.held) },
              ]} />
            ),
          },
          downloadTab("The stocks shown as a CSV, with the value held, trades, estimate, likely range and the result without trades.", "trump-stock-gains-2026.csv", () => [["company", "ticker", "held_31_dec_2025_low_usd", "held_31_dec_2025_high_usd", "trades_2026", "total_return_pct", "estimate_usd_m", "range_low_usd_m", "range_high_usd_m", "if_no_trades_usd_m"], ...stocks.map((s) => [s.name, s.ticker, s.low, s.high, s.trades, s.ret, s.est, s.lo, s.hi, s.held])]),
        ]}
      />
      <ChartCard
        id="trump-months-title" title="Value of purchases and sales each month"
        description="Stocks, funds and bonds, at the middle of each reported range." date={traded}
        tabs={[
          { label: "Chart", content: <><div className="chart-key"><Swatch color={BUY}>Purchases</Swatch><Swatch color={SELL}>Sales</Swatch></div><Months /></> },
          { label: "Tabular data", short: "Tabular", scroll: true, content: <DataTable rows={months} rowKey={(m) => m.month} columns={[{ key: "m", header: "Month", render: (m) => monthName(m.month) }, { key: "bn", header: "Purchases", align: "right", render: (m) => fmtInt(m.buy.n) }, { key: "b", header: "Value", align: "right", render: (m) => size(m.buy.mid) }, { key: "sn", header: "Sales", align: "right", render: (m) => fmtInt(m.sale.n) }, { key: "s", header: "Value", align: "right", render: (m) => size(m.sale.mid) }]} /> },
          downloadTab("Every month as a CSV, with the number of trades and the lowest, middle and highest value the reports allow.", "trump-trades-2026-by-month.csv", () => [["month", "purchases", "purchases_low_usd_m", "purchases_mid_usd_m", "purchases_high_usd_m", "sales", "sales_low_usd_m", "sales_mid_usd_m", "sales_high_usd_m"], ...months.map((m) => [m.month, m.buy.n, m.buy.low, m.buy.mid, m.buy.high, m.sale.n, m.sale.low, m.sale.mid, m.sale.high])]),
        ]}
      />
      <ChartCard
        id="trump-swaps-title" title="Trades over $1 million in Amazon, Meta and Microsoft"
        description="The accounts sold $5 million to $25 million of each on 10 February and bought the same range on 17 April, at higher prices." date={period}
        tabs={[
          { label: "Chart", content: <><div className="chart-key"><span><span style={{ color: BUY }}>▲</span>Purchase</span><span><span style={{ color: SELL }}>▼</span>Sale</span><span>Larger: $5 million or more</span><span>Line: share price</span></div>{big.map((b) => <Swap key={b.ticker} stock={b} />)}</> },
          { label: "Tabular data", short: "Tabular", scroll: true, content: <DataTable rows={swaps} rowKey={(t) => `${t.ticker}-${t.date}`} columns={[{ key: "n", header: "Company", render: (t) => t.name }, { key: "d", header: "Date", render: (t) => day(t.date) }, { key: "t", header: "Type", render: (t) => (t.buy ? "Purchase" : "Sale") }, { key: "v", header: "Value", align: "right", render: tradeSize }, { key: "p", header: "Share price", align: "right", render: (t) => `$${Math.round(t.price)}` }]} /> },
          downloadTab("Each of these trades as a CSV.", "trump-largest-trades-2026.csv", () => [["company", "ticker", "date", "type", "value_low_usd", "value_high_usd", "closing_price_usd"], ...swaps.map((t) => [t.name, t.ticker, t.date, t.buy ? "Purchase" : "Sale", t.low, t.high, t.price])]),
        ]}
      />
      <div className="chart-fit">
        <ChartCard
          id="trump-mix-title" title="What the accounts held"
          description="His annual report gives ranges, so each total has a lowest and a highest value. Two cash accounts are only listed as over $50 million, so cash has no upper limit." date={dayYear(data.from)}
          tabs={[
            { label: "Chart", content: <><div className="chart-key"><Swatch color={GAIN}>At least</Swatch><Swatch color={PALE}>At most</Swatch></div><Mix /></> },
            { label: "Tabular data", short: "Tabular", content: <DataTable rows={mix} rowKey={(m) => m.kind} columns={[{ key: "k", header: "Type", render: (m) => KIND[m.kind] }, { key: "n", header: "Entries", align: "right", render: (m) => fmtInt(m.n) }, { key: "l", header: "Lowest", align: "right", render: (m) => size(m.low) }, { key: "h", header: "Highest", align: "right", render: (m) => (m.open ? "Not stated" : size(m.high)) }]} /> },
          ]}
        />
        <ChartCard
          id="trump-outside-title" title="His stocks next to Trump Media and World Liberty"
          description="Both are held outside the accounts. Assumes he kept every share and token in his annual report." date={period}
          tabs={[
            { label: "Chart", content: <Outside /> },
            { label: "Tabular data", short: "Tabular", content: <DataTable rows={own} rowKey={(o) => o.name} columns={[{ key: "n", header: "Asset", render: (o) => o.name }, { key: "c", header: "Held", align: "right", render: (o) => (o.count > 1e9 ? `${o.count / 1e9} billion` : `${o.count / 1e6} million`) }, { key: "a", header: "Price at end of 2025", align: "right", hideBelow: "sm", render: (o) => `$${o.p0.toFixed(o.p0 < 1 ? 3 : 2)}` }, { key: "b", header: "Latest price", align: "right", hideBelow: "sm", render: (o) => `$${o.p1.toFixed(o.p1 < 1 ? 4 : 2)}` }, { key: "e", header: "Change", align: "right", render: (o) => money(o.est) }]} /> },
          ]}
        />
      </div>
      <section className="insight-about">
        <h2>About the data</h2>
        <ul>
          <li>Filings give value ranges, not exact amounts. We drew thousands of random amounts inside them, dropped draws that sold more than was held, and show the middle result. The likely range holds 90% of them.</li>
          <li>If the true amounts sit nearer the low end of their ranges, the gain on all stocks would be about {size(total.lowEnd)}.</li>
          <li>Trades after {day(data.tradesTo)} are not public yet, so we assume there were none. Half of the trades took more than {data.medianDaysToPublish} days to be published.</li>
          <li>The stock totals cover {Math.round(data.pricedShare * 100)}% of the value of his single stocks. The rest have no price for the full year, mostly after a takeover, or an unclear name.</li>
          <li>World Liberty tokens trade thinly and his may be locked, so their market price is only a guide.</li>
          <li>Sources: our <Link to="/filer/oge_donald_trump">record of his trades</Link>, read from his <ExtLink href={OGE}>transaction reports</ExtLink>, his <ExtLink href={ANNUAL}>annual report</ExtLink> for 2025, and Yahoo Finance prices with dividends.</li>
        </ul>
      </section>
    </>
  );
}
