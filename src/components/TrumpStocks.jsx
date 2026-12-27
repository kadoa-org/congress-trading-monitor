import { useLayoutEffect, useRef, useState } from "react";
import data from "../static/trump-stocks-2026.json";
import { ChartCard, DataTable } from "../kit";
import { ExtLink, fmtInt, Link } from "../ui";

// Estimated 2026 gain or loss on the eight largest stocks in Trump's accounts at the end of 2025, with every trade
// they reported since. Built by make_data.py (charts/trump-stocks-2026 in the Data viz project files). Amounts are in
// millions of dollars: `est` is the median of 200,000 draws inside the filed value ranges, `lo` to `hi` hold 90% of
// them, and `held` is the result had the accounts not traded.
const GAIN = "#0072B2", LOSS = "#D55E00", INK = "#0b0c0c", MUTED = "#505a5f";
const ANNUAL = "https://extapps2.oge.gov/201/Presiden.nsf/PAS+Index/69AEAA9D7455ACD585258E27002DDEE1/$FILE/Donald-J-Trump-2026-278ANNUAL.pdf";
const OGE = "https://www.oge.gov/Web/OGE.nsf/Officials%20Individual%20Disclosures%20Search%20Collection?OpenForm";
const TABLES = "https://huggingface.co/datasets/amarharolikar/trump-stock-trades-financial-disclosures";
const MANAGED = "https://www.fortune.com/2026/05/15/trump-stock-trades-brokerage-iran-war-ai-big-tech-market-moving/";
const { stocks } = data;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (s) => `${+s.slice(8)} ${MONTHS[+s.slice(5, 7) - 1]}`;
const dayYear = (s) => `${day(s)} ${s.slice(0, 4)}`;
const sign = (v) => (v < 0 ? "−" : "+");
// Whole millions, with one decimal below one million so a small loss does not read as zero.
const size = (v) => (Math.abs(v) < 0.95 ? Math.abs(v).toFixed(1) : String(Math.round(Math.abs(v))));
const money = (v) => `${sign(v)}$${size(v)}M`;
const span = (s) => `${money(s.lo)} to ${money(s.hi)}`;
const held = (s) => `$${Math.round(s.low / 1e6)}M to $${Math.round(s.high / 1e6)}M`;

function download() {
  const csv = ["company,ticker,held_31_dec_2025_low_usd,held_31_dec_2025_high_usd,trades_2026,total_return_pct,estimate_usd_m,range_low_usd_m,range_high_usd_m,if_no_trades_usd_m",
    ...stocks.map((s) => [s.name, s.ticker, s.low, s.high, s.trades, s.ret, s.est, s.lo, s.hi, s.held].join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv + "\n"], { type: "text/csv" }));
  const a = document.createElement("a"); a.href = url; a.download = "trump-stock-gains-2026.csv"; a.click(); URL.revokeObjectURL(url);
}

// One bar per stock with the likely range as a line. The plot is one tab stop: arrow keys step through the stocks,
// Escape closes the card.
function Bars() {
  const ref = useRef(null), [width, setWidth] = useState(0);
  const [picked, setPicked] = useState(null), [hover, setHover] = useState(null);
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    setWidth(ref.current.getBoundingClientRect().width);
    const ro = new ResizeObserver((e) => setWidth(e[0].contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  // On phones the name sits above its bar, so the bars keep the full width.
  const narrow = width < 640, W = Math.max(280, width), ROW = narrow ? 58 : 48, TOP = 30, BAR = 26, H = TOP + stocks.length * ROW + 6;
  // The longest ranges reach the ends of the scale, with room outside them for the value.
  const X0 = narrow ? 0 : 110, PAD = 66, MIN = Math.min(...stocks.map((s) => s.lo)), MAX = Math.max(...stocks.map((s) => s.hi));
  const x = (v) => X0 + PAD + ((v - MIN) / (MAX - MIN)) * (W - X0 - 2 * PAD);
  const top = (i) => TOP + i * ROW + (narrow ? 24 : 8);
  const at = hover ?? picked, active = at == null ? null : stocks[at];
  const row = (e) => {
    const i = Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top - TOP) / ROW);
    return i >= 0 && i < stocks.length ? i : null;
  };
  const onKey = (e) => {
    if (e.key === "Escape") { setHover(null); return setPicked(null); }
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return undefined;
    e.preventDefault(); setHover(null);
    return setPicked((p) => (p == null ? 0 : (p + step + stocks.length) % stocks.length));
  };
  const cardW = 270, cardH = 172;
  // The card goes on the empty side of zero, beside the row; on phones it goes above or below the row.
  const left = !active ? 0 : narrow ? Math.max(0, (W - cardW) / 2) : active.est < 0 ? Math.min(x(0) + 40, W - cardW) : Math.max(X0, x(0) - 40 - cardW);
  const cardTop = !active ? 0 : narrow ? (at < stocks.length / 2 ? top(at) + BAR + 10 : top(at) - 34 - cardH) : Math.min(Math.max(top(at) + BAR / 2 - cardH / 2, 0), H - cardH);
  return (
    <div ref={ref} style={{ position: "relative", minHeight: H }}>
      {width > 0 && (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} tabIndex={0} role="img" onKeyDown={onKey}
          onPointerMove={(e) => { if (e.pointerType === "mouse") setHover(row(e)); }}
          onPointerLeave={(e) => { if (e.pointerType === "mouse") setHover(null); }}
          onClick={(e) => { const i = row(e); setPicked((p) => (p === i ? null : i)); }}
          aria-label={active ? `${active.name}: ${money(active.est)}, likely range ${span(active)}.` : `Estimated gain or loss in 2026 on eight stocks: ${stocks.map((s) => `${s.name} ${money(s.est)}`).join(", ")}. Use the arrow keys to read each stock.`}>
          {[-10, 0, 10].map((v) => (
            <g key={v}>
              <line x1={x(v)} x2={x(v)} y1={22} y2={H} stroke={v ? "rgba(0,0,0,0.1)" : INK} strokeWidth={v ? 1 : 1.5} />
              <text x={x(v)} y={14} textAnchor="middle" fontSize="14" fill={MUTED}>{v ? `${sign(v)}$${Math.abs(v)}M` : "$0"}</text>
            </g>
          ))}
          {stocks.map((s, i) => {
            const y = top(i), mid = y + BAR / 2, a = x(s.lo), b = x(s.hi), line = `M${a} ${mid}H${b}M${a} ${mid - 6}V${mid + 6}M${b} ${mid - 6}V${mid + 6}`;
            return (
              <g key={s.ticker}>
                <text x={0} y={narrow ? y - 7 : mid + 5} fontSize="16" fill={INK} stroke="#fff" strokeWidth="4" strokeLinejoin="round" paintOrder="stroke">{s.name}</text>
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
        <div aria-hidden="true" style={{ position: "absolute", top: cardTop, left, width: cardW, boxSizing: "border-box", background: "#fff", border: `2px solid ${INK}`, padding: "10px 14px", fontSize: 16, lineHeight: "22px", pointerEvents: "none" }}>
          <b>{active.name}</b> <span style={{ color: MUTED }}>{active.ticker}</span>
          <div style={{ fontSize: 24, lineHeight: "32px", fontWeight: 700 }}>{money(active.est)}</div>
          Likely range {span(active)}<br />
          Held {held(active)}<br />
          {active.trades} trades reported since<br />
          <span style={{ color: MUTED }}>Without them: {money(active.held)}</span>
        </div>
      )}
    </div>
  );
}

export default function TrumpStocks() {
  const best = stocks[0], worst = stocks.at(-1);
  return (
    <>
      <h1 className="dk-h1">Trump&apos;s 2026 stock gains and losses</h1>
      <p className="govuk-body-l">
        Of the eight largest stocks in his accounts, {best.name} added an estimated ${size(best.est)} million and {worst.name} lost ${size(worst.est)} million. Filings give value ranges, not exact amounts, so every figure is an estimate.
      </p>
      <ChartCard
        id="trump-stocks-title"
        title="Estimated gain or loss on the eight largest stocks in his accounts"
        description={`Counts the ${fmtInt(data.trades)} trades in these stocks that his accounts reported for January to September. Trump Media, which a trust holds, is not included.`}
        date={`${dayYear(data.from)} to ${dayYear(data.to)}`}
        tabs={[
          {
            label: "Chart",
            content: (
              <>
                <div className="chart-key">
                  <span><i style={{ background: GAIN }} />Gain</span>
                  <span><i style={{ background: LOSS }} />Loss</span>
                  <span><svg width="26" height="12" aria-hidden="true"><path d="M1 6H25M1 1V11M25 1V11" stroke={INK} strokeWidth="1.5" fill="none" /></svg>Likely range</span>
                </div>
                <p className="mt-0 mb-3 text-[16px]" style={{ color: MUTED }}>Hover over a stock, tap it or use the arrow keys for details.</p>
                <Bars />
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
          { label: "Download", content: <><p className="govuk-body">All eight stocks as a CSV, with the value held, trades, estimate, likely range and the result without trades.</p><button type="button" className="govuk-button govuk-button--secondary" onClick={download}>Download CSV</button></> },
        ]}
      />
      <section className="insight-about">
        <h2>About the data</h2>
        <ul>
          <li>These were the eight largest single stocks in Trump&apos;s eight investment accounts on {dayYear(data.from)}. Funds and bonds are left out.</li>
          <li>We drew 200,000 random amounts inside the filed ranges and dropped draws where the accounts sold more than they held. The bar is the middle result, and the likely range holds 90% of them.</li>
          <li>Trades matter: on 10 February the accounts sold $5 million to $25 million each of Amazon, Meta and Microsoft, and later bought all three again.</li>
          <li>Trades after {day(data.tradesTo)} are not public yet, so we assume there were none.</li>
          <li>Outside managers run the accounts, according to the Trump Organization (<ExtLink href={MANAGED}>Fortune</ExtLink>).</li>
          <li>Sources: Trump&apos;s <ExtLink href={ANNUAL}>annual report</ExtLink> and <ExtLink href={OGE}>transaction reports</ExtLink>, read with <ExtLink href={TABLES}>TigZig&apos;s tables</ExtLink>, and Yahoo Finance prices with dividends.</li>
        </ul>
      </section>
    </>
  );
}
