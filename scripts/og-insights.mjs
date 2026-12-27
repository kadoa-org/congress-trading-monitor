// Link previews for the insight pages, from the same data the pages read, with the shared layout in og-insight.mjs.
// An insight that sets its own ogImage in src/insights.js keeps it and is skipped; every other insight gets
// public/og/<slug>.png from the template, which the prerender points og:image at. Run with bun (it reads the .jsx).
import { renderDemographics } from "./og-demographics.mjs";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { GROUPS, perMillion } from "../src/components/LobbyingScatter.jsx";
import { INSIGHTS } from "../src/insights.js";
import { renderOgImages } from "./og-insight.mjs";

const root = resolve(import.meta.dirname, "..");
const load = (name) => JSON.parse(readFileSync(join(root, "public/data", name), "utf8"));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (s) => { const d = new Date(`${s}T00:00:00Z`); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const int = (v) => v.toLocaleString("en-US");
// The weekly chart's colours (BUY and SELL in WeeklyFlows.jsx).
const BUY = "#00703c", SELL = "#d4351c";
// The Trump trades charts' colours (C in TradeCharts.jsx), matching the POTUS Tracker's image of the same insight.
const TRUMP = "#0072B2", CONGRESS = "#505a5f";

// One builder per insight without a custom image, returning the spec for its h1 and key numbers.
const BUILDERS = {
  "weekly-trading": () => {
    const flows = load("flows.json");
    const buys = flows.reduce((s, r) => s + r.buys, 0), sells = flows.reduce((s, r) => s + r.sells, 0), net = buys - sells;
    return {
      title: "Weekly buying and selling",
      key: `Stock trades by members of Congress since January 2025, to the week starting ${day(flows.at(-1).week)}.`,
      figures: [
        { value: int(buys), label: "Purchases", colour: BUY },
        { value: int(sells), label: "Sales", colour: SELL },
        { value: `${net > 0 ? "+" : net < 0 ? "−" : ""}${int(Math.abs(net))}`, label: "Net purchases" },
      ],
      source: "House and Senate periodic transaction reports",
    };
  },
  "lobbying-vs-market-cap": () => {
    const { rows, medians, year } = load("lobbying-mcap.json");
    // The page's sector figures are these medians; check them against the rows so the image cannot drift from them.
    for (const g of Object.keys(GROUPS)) {
      const v = rows.filter((r) => r.g === g).map(perMillion).sort((a, b) => a - b), m = v.length / 2;
      const median = v.length % 2 ? v[Math.floor(m)] : (v[m - 1] + v[m]) / 2;
      if (Math.round(median) !== medians[g]) throw new Error(`lobbying-mcap.json median for ${g} is ${medians[g]}, rows give ${median}`);
    }
    return {
      title: "Tech companies spend the least on lobbying for their size, defense the most",
      key: `Median federal lobbying in ${year} per $1M of market cap, across ${rows.length} US companies traded by members of Congress.`,
      rows: Object.keys(GROUPS).sort((a, b) => medians[b] - medians[a]).map((g) => ({ label: GROUPS[g].label, value: medians[g], text: `$${medians[g]}`, colour: GROUPS[g].color })),
      source: "LDA.gov, SEC",
    };
  },
  "congress-generations": () => {
    const { asOf, chambers, history } = JSON.parse(readFileSync(join(root, "src/static/congress-generations.json"), "utf8"));
    const senate = chambers.find((c) => c.key === "sen"), boomers = senate.rows.find((r) => r.key === "Boomers");
    const pct = (v) => `${Math.round(v)}%`;
    return {
      title: INSIGHTS.find((i) => i.slug === "congress-generations").title,
      key: `Members of the Congress elected in 2026, with seats decided by ${day(asOf)}.`,
      figures: [
        { value: String(history.congress.latest["Gen X"]), label: "Gen X members", colour: CONGRESS },
        { value: String(history.congress.latest.Boomers), label: "Boomers", colour: "#00703c" },
        { value: pct(boomers.share), label: "Boomers' share of Senate seats" },
      ],
      source: "congress-legislators, Wikipedia, Census Bureau",
    };
  },
  "congress-vs-sp500": () => {
    const d = JSON.parse(readFileSync(join(root, "src/static/congress-vs-sp500.json"), "utf8"));
    return {
      title: INSIGHTS.find((i) => i.slug === "congress-vs-sp500").title,
      key: `Average return one year after ${int(d.purchases)} stock purchases since 2014.`,
      figures: [
        { value: `${d.stock}%`, label: "Stocks members bought", colour: TRUMP },
        { value: `${d.market}%`, label: "S&P 500, same days", colour: CONGRESS },
      ],
      source: "House and Senate disclosures, Yahoo Finance",
    };
  },
  "trade-concentration": () => {
    const { members, total, from } = JSON.parse(readFileSync(join(root, "src/static/trade-concentration.json"), "utf8"));
    const lead = members.slice(0, 4), rest = total - lead.reduce((s, m) => s + m.trades, 0);
    return {
      title: INSIGHTS.find((i) => i.slug === "trade-concentration").title,
      key: `Trades reported by ${members.length} members of Congress since January ${from.slice(0, 4)}.`,
      rows: [
        // Party colours, as on the page (C in TradeConcentration.jsx).
        ...lead.map((m) => ({ label: m.name, value: m.trades, text: int(m.trades), colour: { D: "#0072B2", R: "#D55E00" }[m.party] ?? CONGRESS })),
        { label: `The other ${members.length - lead.length}`, value: rest, text: int(rest), colour: CONGRESS },
      ],
      source: "House and Senate periodic transaction reports",
    };
  },
  "pacs-members-of-congress": () => {
    const { pacs, totalMembers } = JSON.parse(readFileSync(join(root, "src/static/pac-reach.json"), "utf8"));
    return {
      title: INSIGHTS.find((i) => i.slug === "pacs-members-of-congress").title.replace("–", "\u2060–\u2060"), // keeps the years on one line
      key: `How many of the ${totalMembers} sitting members each group donated to through its fund (PAC).`,
      rows: pacs.slice(0, 6).map(([name, , members]) => ({ label: name.replace("National Association of ", "").replace(" Association", "").replace("America's ", "").replace("Cooperatives", "Co-ops"), value: members, text: String(members), colour: "#0072B2" })),
      source: "FEC",
    };
  },
  "ai-donations-huang-hearing": () => {
    const { companies, senators } = JSON.parse(readFileSync(join(root, "src/static/ai-donations.json"), "utf8"));
    // Net of refunds, as the page sums them.
    const total = (c) => senators.reduce((sum, m) => sum + (m.employees[c] ?? 0), 0);
    const rows = companies.map((c) => ({ c, v: total(c) })).sort((a, b) => b.v - a.v);
    return {
      title: INSIGHTS.find((i) => i.slug === "ai-donations-huang-hearing").title,
      key: "Employee donations to the 23 senators, by company.",
      // Every company in the page chart's employee blue: no company is singled out.
      rows: rows.map(({ c, v }) => ({ label: c === "NVIDIA" ? "Nvidia" : c, value: v, text: v < 1000 ? `$${int(v)}` : `$${int(Math.round(v / 1000))}K`, colour: "#0072B2" })),
      source: "FEC",
    };
  },
  "trump-nvidia": () => {
    const { trump, congress } = JSON.parse(readFileSync(join(root, "src/static/nvidia-huang.json"), "utf8"));
    return {
      title: INSIGHTS.find((i) => i.slug === "trump-nvidia").title,
      key: `Trump held $${(trump.held.low / 1e6).toFixed(1)} million to $${Math.round(trump.held.high / 1e6)} million of Nvidia stock at the end of last year.`,
      figures: [
        { value: int(trump.trades.length), label: "Trump's trades this year", colour: TRUMP },
        { value: int(congress.trades.length), label: `Trades by ${congress.members.length} members of Congress`, colour: CONGRESS },
      ],
      source: "OGE, House and Senate disclosures",
    };
  },
  "trump-stocks-2026": () => {
    const { total, own, trades } = JSON.parse(readFileSync(join(root, "src/static/trump-stocks-2026.json"), "utf8"));
    const outside = own.reduce((sum, o) => sum + o.est, 0);
    return {
      title: INSIGHTS.find((i) => i.slug === "trump-stocks-2026").title,
      key: `Estimated gain and loss, counting ${int(trades)} reported trades.`,
      figures: [
        { value: `+$${Math.round(total.est)}M`, label: "Stocks in his accounts", colour: TRUMP },
        { value: `−$${(-outside / 1000).toFixed(1)}B`, label: "Trump Media and World Liberty", colour: "#B34E00" },
      ],
      source: "OGE disclosures, Yahoo Finance",
    };
  },
  "trump-trades": () => {
    const t = JSON.parse(readFileSync(join(root, "src/static/trump-trades.json"), "utf8")).totals;
    return {
      title: INSIGHTS.find((i) => i.slug === "trump-trades").title,
      key: "Disclosed trades, January 2025 to August 2026.",
      figures: [
        { value: int(t.trump), label: `Trump's ${t.accounts} accounts`, colour: TRUMP },
        { value: int(t.congress), label: `${t.members} members of Congress`, colour: CONGRESS },
      ],
      source: "OGE, House and Senate disclosures, Truth Social",
    };
  },
};

const images = INSIGHTS.filter((i) => !i.ogImage).map((i) => {
  if (!BUILDERS[i.slug]) throw new Error(`No link preview for insight ${i.slug}: add a builder to scripts/og-insights.mjs or an ogImage to src/insights.js`);
  return { out: join(root, "public/og", `${i.slug}.png`), thumb: join(root, "public/og/thumbs", `${i.slug}.png`), ...BUILDERS[i.slug]() };
});
renderOgImages({ name: "Congress Trading Monitor", icon: "🏛️", url: "kadoa.com/congress" }, images);
renderDemographics();
