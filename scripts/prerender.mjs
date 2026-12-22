// Render the actual React pages and their initial data, plus route metadata and sitemap.

import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

import { companyName } from "./companyName.mjs";
import { INSIGHTS } from "../src/insights.js";
import { filerTitle, isIndexedTicker, tickerTitle, TITLES } from "../src/seo.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist", "congress"); // vite outDir (site lives under /congress/)
const DATA = path.join(ROOT, "public", "data");
const PREFIX = "/congress"; // public path prefix behind the www.kadoa.com reverse proxy
const BASE = `https://www.kadoa.com${PREFIX}`;

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// BreadcrumbList JSON-LD from [label, absoluteUrl] pairs. Must mirror the
// visible breadcrumb trail (Overview › Politicians/Stocks › Name) exactly.
const crumbLd = (crumbs) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
});

// Article JSON-LD for an insight page. Kadoa is author and publisher on every site, so search engines tie the
// insights on all dataset sites to one organisation. The date comes from src/insights.js and must be set.
const KADOA = { "@type": "Organization", name: "Kadoa", url: "https://www.kadoa.com", logo: "https://www.kadoa.com/images/kadoa-icon.svg" };
function articleLd(insight, url, image) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(insight.published ?? "")) throw new Error(`insight ${insight.slug} needs published: "YYYY-MM-DD" in src/insights.js`);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: insight.title,
    description: insight.seoDescription,
    image,
    datePublished: insight.published,
    ...(insight.updated ? { dateModified: insight.updated } : {}),
    author: KADOA,
    publisher: KADOA,
    mainEntityOfPage: url,
    isPartOf: { "@type": "WebSite", name: "Congress Trading Monitor", url: BASE },
  };
}

// The insights manifest at /congress/insights.json. The kadoa.com/insights hub reads it to list this site's insights
// beside the other sites'. Same shape on every site.
function insightsManifest() {
  return {
    version: 1,
    site: { key: "congress", name: "Congress Trades", url: BASE },
    items: INSIGHTS.map((i) => {
      if (!["research", "chart"].includes(i.format)) throw new Error(`insight ${i.slug} needs format: "research" or "chart" in src/insights.js`);
      // The thumbnail is the chart alone, from scripts/og-insights.mjs; insights with a custom image have none.
      const hasThumb = fs.existsSync(path.join(ROOT, "public/og/thumbs", `${i.slug}.png`));
      return {
        slug: i.slug,
        url: `${BASE}/insights/${i.slug}`,
        title: i.title,
        description: i.summary,
        image: i.ogImage ? `${BASE}/${i.ogImage}` : `${BASE}/og/${i.slug}.png`,
        ...(hasThumb ? { thumbnail: `${BASE}/og/thumbs/${i.slug}.png` } : {}),
        format: i.format,
        published: i.published,
        ...(i.updated ? { updated: i.updated } : {}),
      };
    }).sort((a, b) => b.published.localeCompare(a.published)),
  };
}

const fmtUsd = (n) => {
  if (!n) return null;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  return `$${Math.round(n / 1e3)}K`;
};

function loadJson(name) {
  return JSON.parse(fs.readFileSync(path.join(DATA, name), "utf8"));
}

const int = (n) => n.toLocaleString("en-US");
const plural = (n, one, many = `${one}s`) => `${int(n)} ${n === 1 ? one : many}`;
// The parts in order, as many as fit a search result's 155 characters.
const describe = (...parts) => parts.reduce((text, part) => (part && text.length + part.length + 1 <= 155 ? `${text} ${part}` : text));

// "Who traded X?" is answered in the description and the static HTML, by name.
function tickerRoute(t) {
  const { trades } = loadJson(`ticker/${encodeURIComponent(t.ticker)}.json`);
  const company = companyName(trades, t.ticker);
  const names = new Map(trades.map((tr) => [tr.filer_id, tr])); // the ids in order of their latest trade
  const members = [...names.values()].filter((tr) => tr.branch !== "executive").length;
  const officials = names.size - members;
  const who = [members && plural(members, "member of Congress", "members of Congress"), officials && plural(officials, "official")].filter(Boolean).join(" and ");
  const recent = [...names.values()].slice(0, 3).map((tr) => tr.filer_name).join(", ");
  return {
    path: `/ticker/${t.ticker}`,
    title: tickerTitle(t.ticker, company),
    description: describe(
      `${who} disclosed ${plural(t.trade_count, "trade")} in ${t.ticker} shares: ${plural(t.purchases, "buy")}, ${plural(t.sales, "sell")}.`,
      `Most recently ${recent}.`,
      "Dates, amounts and filings.",
    ),
    lastmod: t.latest,
    noindex: !isIndexedTicker(t),
    crumbs: [["Overview", BASE], ["Stocks", `${BASE}/tickers`], [t.ticker, `${BASE}/ticker/${t.ticker}`]],
  };
}

// The day the About page's text last changed.
const ABOUT_CHANGED = "2026-12-22";

// ── route definitions ────────────────────────────────────────────────────────

function buildRoutes() {
  const filers = loadJson("filers.json");
  const tickers = loadJson("tickers.json");
  const stats = loadJson("stats.json");
  const updated = stats.latestDisclosure;
  const routes = [];

  routes.push(
    {
      path: "/filers",
      title: TITLES.filers,
      description: `${plural(filers.length, "member of Congress or senior official", "members of Congress and senior officials")} with disclosed stock trades, ranked by trades, amount, lateness and return.`,
      lastmod: updated,
    },
    {
      path: "/tickers",
      title: TITLES.tickers,
      description: `The stocks members of Congress and senior officials trade most: ${tickers.filter((t) => t.ticker !== "US-TBILL").slice(0, 5).map((t) => t.ticker).join(", ")} and ${int(tickers.length - 5)} more, with buys, sells and amounts.`,
      lastmod: updated,
    },
    {
      path: "/trades",
      title: TITLES.trades,
      description: "The newest stock trades disclosed by members of Congress and senior officials: who, which stock, how much, when, and how it did since.",
      lastmod: updated,
    },
    {
      path: "/insights",
      title: TITLES.insights,
      description: "Who serves in Congress, what members own and how they trade: charts and analyses from their public disclosures.",
      lastmod: INSIGHTS.map((i) => i.updated ?? i.published).sort().at(-1),
    },
    ...INSIGHTS.map((i) => {
      const url = `${BASE}/insights/${i.slug}`;
      // A custom image when the insight sets one, else the template image from scripts/og-insights.mjs.
      const ogImage = i.ogImage
        ? { url: `${BASE}/${i.ogImage}`, alt: i.ogImageAlt, width: 2400, height: 1260 }
        : { url: `${BASE}/og/${i.slug}.png`, alt: `${i.title}: ${i.summary}`, width: 1200, height: 630 };
      return {
        path: `/insights/${i.slug}`,
        title: i.seoTitle,
        description: i.seoDescription,
        ogImage,
        lastmod: i.updated ?? i.published,
        jsonLd: articleLd(i, url, ogImage.url),
      };
    }),
    {
      path: "/lobbying",
      title: TITLES.lobbying,
      description: "Stock trades by members of Congress in companies that lobbied on bills before their committees, with the bills behind each match.",
      lastmod: updated,
    },
    {
      path: "/about",
      title: TITLES.about,
      description: "Where the data comes from, which reports are missing, when a trade counts as late, and how returns are calculated.",
      lastmod: ABOUT_CHANGED,
    },
  );

  for (const f of filers) {
    const role = (f.office ?? ([f.level, f.agency].filter(Boolean).join(", ") || (f.branch === "executive" ? "Executive branch official" : "Member of Congress"))).replace(" · ", ", ");
    routes.push({
      path: `/filer/${f.id}`,
      title: filerTitle(f),
      description: describe(
        `${f.full_name} disclosed ${plural(f.trade_count, "stock trade")}: ${plural(f.purchases, "buy")}, ${plural(f.sales, "sell")}${f.est_volume ? `, about ${fmtUsd(f.est_volume)} in all` : ""}.`,
        `${role}.`,
        "See the stocks, dates, returns and original filings.",
      ),
      lastmod: f.latest,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        mainEntity: { "@type": "Person", name: f.full_name, jobTitle: role },
        url: `${BASE}/filer/${f.id}`,
      },
      crumbs: [["Overview", BASE], ["Politicians", `${BASE}/filers`], [f.full_name, `${BASE}/filer/${f.id}`]],
    });
  }

  for (const t of tickers) {
    routes.push(tickerRoute(t));
  }

  return routes;
}

// ── templating ───────────────────────────────────────────────────────────────

function renderRoute(template, route) {
  const url = `${BASE}${route.path}`;
  // Function replacements throughout: "$210.4M" in a replacement string would be read as a reference to group 2.
  let html = template
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(route.title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/s, (_m, a, b) => `${a}${esc(route.description)}${b}`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, (_m, a, b) => `${a}${url}${b}`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, (_m, a, b) => `${a}${url}${b}`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, (_m, a, b) => `${a}${esc(route.title)}${b}`)
    .replace(
      /(<meta\s+property="og:description"\s+content=")[^"]*(")/s,
      (_m, a, b) => `${a}${esc(route.description)}${b}`,
    )
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, (_m, a, b) => `${a}${esc(route.title)}${b}`)
    .replace(
      /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/s,
      (_m, a, b) => `${a}${esc(route.description)}${b}`,
    );

  // A route with its own share image replaces the site-wide one in every og:image and twitter:image tag.
  if (route.ogImage) {
    const { url: img, alt, width, height } = route.ogImage;
    html = html
      .replace(/(<meta property="og:image" content=")[^"]*(")/, (_m, a, b) => `${a}${img}${b}`)
      .replace(/(<meta property="og:image:width" content=")[^"]*(")/, (_m, a, b) => `${a}${width}${b}`)
      .replace(/(<meta property="og:image:height" content=")[^"]*(")/, (_m, a, b) => `${a}${height}${b}`)
      .replace(/(<meta property="og:image:alt" content=")[^"]*(")/, (_m, a, b) => `${a}${esc(alt)}${b}`)
      .replace(/(<meta name="twitter:image" content=")[^"]*(")/, (_m, a, b) => `${a}${img}${b}`)
      .replace(/(<meta name="twitter:image:alt" content=")[^"]*(")/, (_m, a, b) => `${a}${esc(alt)}${b}`);
  }

  if (route.noindex) html = html.replace("</head>", `<meta name="robots" content="noindex, follow" /></head>`);

  const schemas = [route.jsonLd, route.crumbs && crumbLd(route.crumbs)].flat().filter(Boolean);
  if (schemas.length) {
    const tags = schemas.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join("");
    html = html.replace("</head>", `${tags}</head>`);
  }

  return html;
}

// Pages render in full at build time, but the data behind them no longer rides inside the HTML: the seed names each
// published data file by URL, versioned with a hash of its bytes, and the client fetches those files and hydrates
// with the same data (src/main.jsx).
const fileVersions = new Map();
function fileRef(rel) {
  if (!fileVersions.has(rel)) fileVersions.set(rel, createHash("sha256").update(fs.readFileSync(path.join(DATA, rel))).digest("hex").slice(0, 12));
  return { $file: `${PREFIX}/data/${rel}?v=${fileVersions.get(rel)}` };
}

function injectPage(html, initialPage, renderPage, seed = initialPage) {
  const payload = JSON.stringify(seed).replace(/</g, "\\u003c");
  return html.replace('<div id="root"></div>', () => `<div id="root">${renderPage(initialPage)}</div><script id="page-data" type="application/json">${payload}</script>`);
}

async function buildRenderer() {
  const server = await createServer({
    configFile: false,
    base: "/congress/",
    esbuild: { jsx: "automatic" },
    root: ROOT,
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
    logLevel: "error",
    optimizeDeps: { noDiscovery: true },
  });
  try {
    const mod = await server.ssrLoadModule("/src/renderPage.jsx");
    return { renderPage: mod.renderPage };
  } finally {
    await server.close();
  }
}

// ── main ─────────────────────────────────────────────────────────────────────

const template = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
const { renderPage } = await buildRenderer();
const asOf = Date.now();
const ROUTE_DATASETS = { overview: ["stats", "filers", "tickers", "trades", "returns", "prices"], filers: ["stats", "filers", "returns"], tickers: ["stats", "tickers", "prices"], trades: ["stats", "trades", "filers"], insights: ["stats"], insight: ["stats", "flows", "lobbying-mcap"], lobbying: ["stats", "oversight"], about: ["stats"] };
function routeDatasets(name) {
  return Object.fromEntries(ROUTE_DATASETS[name].map((name) => [name, loadJson(`${name}.json`)]));
}
// The same datasets as file references, for the seed.
function routeDatasetRefs(name) {
  return Object.fromEntries(ROUTE_DATASETS[name].map((name) => [name, fileRef(`${name}.json`)]));
}
const filersById = new Map(loadJson("filers.json").map((f) => [f.id, f]));
const routes = buildRoutes();

let written = 0;
for (const r of routes) {
  const dir = path.join(DIST, r.path.slice(1));
  fs.mkdirSync(dir, { recursive: true });
  let html = renderRoute(template, r);
  let initialPage;
  let seed;
  if (r.path.startsWith("/ticker/") || r.path.startsWith("/filer/")) {
    if (r.path.startsWith("/filer/")) {
      const id = r.path.slice("/filer/".length);
      const filerData = loadJson(`filer/${id}.json`);
      const route = { name: "filer", id, query: {} };
      initialPage = { route, filerData, filers: [filerData.filer], returns: loadJson("returns.json"), asOf };
      seed = { route, filerData: fileRef(`filer/${id}.json`), filers: [filerData.filer], returns: fileRef("returns.json"), asOf };
    } else {
      const symbol = r.path.slice("/ticker/".length);
      // The same file path the ticker page fetches client-side.
      const rel = `ticker/${encodeURIComponent(symbol)}.json`;
      const tickerData = loadJson(rel);
      const filerIds = [...new Set(tickerData.trades.map((t) => t.filer_id))];
      const route = { name: "ticker", symbol, query: {} };
      const filers = filerIds.map((id) => filersById.get(id)).filter(Boolean);
      initialPage = { route, tickerData, filers, asOf };
      seed = { route, tickerData: fileRef(rel), filers, asOf };
    }
  } else if (r.path.startsWith("/insights/")) {
    const route = { name: "insight", slug: r.path.slice("/insights/".length), query: {} };
    initialPage = { route, datasets: routeDatasets("insight"), asOf };
    seed = { route, datasets: routeDatasetRefs("insight"), asOf };
  } else {
    const name = r.path.slice(1);
    const route = { name, query: {} };
    initialPage = { route, datasets: routeDatasets(name), asOf };
    seed = { route, datasets: routeDatasetRefs(name), asOf };
  }
  html = injectPage(html, initialPage, renderPage, seed);
  fs.writeFileSync(path.join(dir, "index.html"), html);
  written++;
}

// The home page, with structured data for the dataset.
const stats = loadJson("stats.json");
const counts = `${int(stats.totalTrades)} trades by ${int(stats.totalFilers)} members of Congress and senior officials`;
const homeRoute = {
  path: "",
  title: TITLES.overview,
  description: `Track the stock trades of Congress: ${counts}, from official filings. Updated daily, free.`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: "Stock trades of the US Congress and senior officials",
      description: `${counts}, read from the reports the STOCK Act requires. ${int(stats.coverage.unreadScans.reports)} House reports filed on paper before 2025 are not yet read.`,
      url: BASE,
      keywords: ["STOCK Act", "congressional stock trades", "insider trading disclosure", "OGE 278-T", "PTR filings"],
      isAccessibleForFree: true,
      license: "https://opensource.org/licenses/MIT",
      creator: { "@type": "Organization", name: "Kadoa", url: "https://www.kadoa.com" },
      temporalCoverage: `${stats.dateRange.from}/${stats.dateRange.to}`,
      dateModified: stats.latestDisclosure,
    },
    { "@context": "https://schema.org", "@type": "WebSite", name: "Congress Trading Monitor", url: BASE },
  ],
  lastmod: stats.latestDisclosure,
};
const home = { name: "overview", query: {} };
fs.writeFileSync(
  path.join(DIST, "index.html"),
  injectPage(renderRoute(template, homeRoute), { route: home, datasets: routeDatasets("overview"), asOf }, renderPage, { route: home, datasets: routeDatasetRefs("overview"), asOf }),
);

// Unknown addresses: the host answers them with this page, at the root of the output folder, and status 404.
const missing = { route: { name: "notFound", query: {} }, datasets: routeDatasets("about"), asOf };
fs.writeFileSync(
  path.join(DIST, "..", "404.html"),
  injectPage(
    renderRoute(template, { path: "", title: "Page not found", description: "There is no page at this address.", noindex: true }).replace(/<link rel="canonical"[^>]*>/, ""),
    missing,
    renderPage,
    { ...missing, datasets: routeDatasetRefs("about") },
  ),
);

// Pages that moved: a member's earlier id, and shares once written with a dot ("BRK.B", now "BRK-B").
const moved = [
  ...Object.entries(loadJson("aliases.json")).map(([from, to]) => [`/filer/${from}`, `/filer/${to}`]),
  ...loadJson("tickers.json").filter((t) => /^[A-Z]+-[A-Z]$/.test(t.ticker)).map((t) => [`/ticker/${t.ticker.replace("-", ".")}`, `/ticker/${t.ticker}`]),
];
const paths = new Set(routes.map((r) => r.path));
for (const [from, to] of moved) {
  if (!paths.has(to) || paths.has(from)) throw new Error(`cannot move ${from} to ${to}`);
  fs.mkdirSync(path.join(DIST, from), { recursive: true });
  fs.writeFileSync(
    path.join(DIST, from, "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="UTF-8" /><title>Page moved</title><link rel="canonical" href="${BASE}${to}" /><meta http-equiv="refresh" content="0; url=${PREFIX}${to}" /><script defer src="${PREFIX}/visit.js"></script></head><body><p>This page moved to <a href="${PREFIX}${to}">${BASE}${to}</a>.</p></body></html>\n`,
  );
}

// The sitemap lists the pages search engines may index, each with the day its data last changed.
const listed = [homeRoute, ...routes.filter((r) => !r.noindex)];
for (const r of listed) if (!/^\d{4}-\d{2}-\d{2}$/.test(r.lastmod ?? "")) throw new Error(`${r.path} has no date for the sitemap`);
fs.writeFileSync(
  path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((r) => `<url><loc>${BASE}${r.path}</loc><lastmod>${r.lastmod}</lastmod></url>`).join("\n")}\n</urlset>\n`,
);
fs.writeFileSync(path.join(DIST, "insights.json"), JSON.stringify(insightsManifest(), null, 2) + "\n");
fs.writeFileSync(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);

console.log(`prerendered ${written + 1} pages, ${listed.length} in the sitemap, ${moved.length} moved addresses`);
