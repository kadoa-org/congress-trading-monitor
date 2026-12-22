// After the build: the prerendered pages carry a small seed that points at versioned data files rather than
// embedding the data, and every file it names exists and parses.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist", "congress");
const seedOf = (html) => JSON.parse(html.match(/<script id="page-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const refs = (v, out = []) => {
  if (Array.isArray(v)) v.forEach((x) => refs(x, out));
  else if (v && typeof v === "object") (typeof v.$file === "string" ? out.push(v.$file) : Object.values(v).forEach((x) => refs(x, out)));
  return out;
};
const pages = ["index.html", "trades/index.html", "tickers/index.html", "filers/index.html", "filer/oge_donald_trump/index.html", "ticker/MSFT/index.html"];
for (const page of pages) {
  const html = fs.readFileSync(path.join(DIST, page), "utf8");
  const seedText = html.match(/<script id="page-data" type="application\/json">([\s\S]*?)<\/script>/)[1];
  // The rendered markup can be large (a filer with thousands of trades); the seed must not carry the data again.
  assert.ok(seedText.length < 100_000, `${page} seed is ${Math.round(seedText.length / 1024)} KB; its data should be in files`);
  const files = refs(seedOf(html));
  assert.ok(files.length > 0, `${page} seed names its data files`);
  for (const url of files) {
    assert.match(url, /^\/congress\/data\/.+\.json\?v=[0-9a-f]{12}$/, `${page}: versioned data URL ${url}`);
    const rel = decodeURIComponent(url.replace(/^\/congress\//, "").replace(/\?v=.*$/, ""));
    JSON.parse(fs.readFileSync(path.join(DIST, rel), "utf8"));
  }
}
console.log(`data shell: ${pages.length} pages point at versioned data files`);

// The sitemap lists exactly the ticker pages worth indexing (isIndexedTicker in src/seo.js); the others carry noindex.
const sitemap = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
const allTickers = JSON.parse(fs.readFileSync(path.join(DIST, "data", "tickers.json"), "utf8"));
const read = (...p) => fs.readFileSync(path.join(DIST, ...p, "index.html"), "utf8");
const noindex = (html) => /<meta name="robots" content="noindex/.test(html);
let indexed = 0;
for (const t of allTickers) {
  const listed = sitemap.includes(`/congress/ticker/${encodeURIComponent(t.ticker)}/<`) || sitemap.includes(`/congress/ticker/${encodeURIComponent(t.ticker)}<`);
  assert.equal(noindex(read("ticker", t.ticker)), !listed, `${t.ticker}: in the sitemap or noindex, not both or neither`);
  indexed += listed;
}
assert.ok(indexed > 1000, `only ${indexed} ticker pages are indexed`);
console.log(`sitemap: ${indexed} of ${allTickers.length} ticker pages indexed`);

// Unknown addresses get this page with status 404 (Vercel serves 404.html at the root of the build).
const notFound = fs.readFileSync(path.join(DIST, "..", "404.html"), "utf8");
assert.ok(noindex(notFound) && notFound.includes("<h1"), "404.html is a noindex page with a heading");

// Every page: the visit script, one title and description of a length search results show in full, and under 2 MB.
let checked = 0;
for (const file of fs.readdirSync(DIST, { recursive: true }).filter((f) => f.endsWith("index.html"))) {
  const html = fs.readFileSync(path.join(DIST, file), "utf8");
  if (/http-equiv="refresh"/.test(html)) continue; // an address that moved
  const text = (re) => (html.match(re)?.[1] ?? "").replaceAll("&amp;", "&").replaceAll("&#39;", "'").replaceAll("&quot;", '"');
  const title = text(/<title>([^<]*)<\/title>/), description = text(/<meta name="description" content="([^"]*)"/);
  assert.ok(html.includes('src="/congress/visit.js"'), `${file} loads visit.js`);
  assert.ok(title && title.length <= 60, `${file}: title of ${title.length} characters: ${title}`);
  assert.ok(description && description.length <= 155, `${file}: description of ${description.length} characters: ${description}`);
  assert.ok(html.includes('property="og:image"'), `${file} has a link preview image`);
  assert.ok(html.length < 2_000_000, `${file} is ${(html.length / 1e6).toFixed(1)} MB`);
  checked++;
}
console.log(`pages: ${checked} checked`);

// The counts on the site add up: totals, people, and the trades listed per person.
const data = (f) => JSON.parse(fs.readFileSync(path.join(DIST, "data", f), "utf8"));
const stats = data("stats.json"), filers = data("filers.json");
const total = filers.reduce((n, f) => n + f.trade_count, 0);
assert.equal(total, stats.totalTrades, "trades of all people add up to the total");
assert.equal(filers.reduce((n, f) => n + f.late_filings, 0), stats.lateFilings, "late trades of all people add up to the total");
for (const id of ["oge_donald_trump", filers[0].id]) assert.equal(data(`filer/${id}.json`).trades.length, filers.find((f) => f.id === id).trade_count, `${id} lists every counted trade`);
console.log(`totals: ${total} trades by ${filers.length} people add up`);
