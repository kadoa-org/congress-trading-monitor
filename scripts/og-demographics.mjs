// Render the party comparisons at twice the card resolution for sharing.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { INSIGHTS } from "../src/insights.js";
import { representationGaps } from "../src/static/demographics.js";

const article = INSIGHTS.find(i => i.slug === "congress-demographics");
const asset = name => readFileSync(join(import.meta.dirname, "og-assets", name)).toString("base64");

function card(thumb) {
  const rows = representationGaps.slice(0, 3).map(({ title, us, parties }) => {
    const bars = parties.map(({ percent }) => {
      const gap = percent - us.percent;
      const size = Math.abs(gap) * 2.55;
      return `<div class="plot"><div class="bar ${gap < 0 ? "negative" : ""}" style="width:${size}px">
        <b>${gap < 0 ? "−" : "+"}${Math.abs(gap).toFixed(1)}</b></div></div>`;
    });
    return `<div class="row"><span>${title.replace("White, non-Hispanic", "White,<br>non‑Hispanic")}</span>${bars.join("")}</div>`;
  });
  return `<!doctype html><meta charset="utf-8"><style>
    @font-face{font-family:Atkinson;src:url(data:font/woff2;base64,${asset("atkinson-700.woff2")});font-weight:700}
    @font-face{font-family:Atkinson;src:url(data:font/woff2;base64,${asset("atkinson-400.woff2")})}
    body{margin:0;border-top:12px solid #1d70b8;padding:46px 64px 0;color:#0b0c0c;font:40px/1.1 Atkinson}
    h1{margin:0;font-size:62px;letter-spacing:-.8px}
    p{margin:10px 0 22px;color:#454f53;font-size:36px}
    .row{display:grid;grid-template-columns:250px 1fr 1fr;align-items:center;height:${thumb ? 130 : 90}px;border-bottom:1px solid #dfe3e6}
    .head{height:56px;text-align:center;font-weight:700}
    .row>:nth-child(2){color:#155fa6}
    .row>:nth-child(3){color:#b93827}
    .plot{position:relative;height:100%;background:linear-gradient(90deg,transparent calc(50% - 1px),#84909a calc(50% - 1px) calc(50% + 1px),transparent calc(50% + 1px))}
    .bar{position:absolute;top:50%;left:50%;transform:translateY(-50%);height:${thumb ? 54 : 40}px;background:currentColor}
    .negative{left:auto;right:50%}
    b{position:absolute;top:50%;transform:translateY(-50%);left:calc(100% + 8px);white-space:nowrap;font-size:40px}
    .negative b{left:auto;right:calc(100% + 8px)}
    footer{display:flex;justify-content:space-between;align-items:center;margin-top:22px;font-size:23px;color:#505a5f}
    img{height:29px}
  </style>
  ${thumb ? "" : `<h1>How representative is Congress?</h1>`}
  <p>January 2025 · Gap from the US share in percentage points</p>
  <div class="row head"><span></span><span>Democrats</span><span>Republicans</span></div>
  ${rows.join("")}
  ${thumb ? "" : `<footer>Congress Trading Monitor · 119th Congress<img src="data:image/svg+xml;base64,${asset("kadoa-logo.svg")}"></footer>`}`;
}

export function renderDemographics() {
  const chrome = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const temp = mkdtempSync(join(tmpdir(), "congress-preview-"));
  try {
    for (const thumb of [false, true]) {
      const dir = join(import.meta.dirname, "../public/og", thumb ? "thumbs" : "");
      mkdirSync(dir, { recursive: true });
      const page = join(temp, "card.html");
      writeFileSync(page, card(thumb));
      execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1200,630",
        `--force-device-scale-factor=${thumb ? 1 : 2}`, "--virtual-time-budget=3000",
        `--screenshot=${join(dir, article.slug + ".png")}`, pathToFileURL(page).href], { stdio: "pipe" });
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

if (import.meta.main) renderDemographics();
