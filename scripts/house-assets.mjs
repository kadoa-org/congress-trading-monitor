// bun scripts/house-assets.mjs <audited 2024 House disclosure cache>
// Keep the individual filings outside the public site. Publish aggregate counts only.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) throw Error("Pass the audited 2024 House disclosure directory");
const read = path => JSON.parse(readFileSync(path, "utf8"));
const { snapshot, records } = read(join(dir, "manifest.json"));
assert.equal(snapshot, "2025-01-03");
const parties = new Map();
for (const state of read("src/static/district-demographics.json")) {
  for (const district of state.districts) {
    if (!district.members.length) continue;
    assert.equal(district.members.length, 1);
    parties.set(state.code + String(district.number).padStart(2, "0"), district.members[0].party);
  }
}
assert.equal(parties.size, 434);
const files = read(join(dir, "batch/bands.json"));
const byId = new Map(files.map(file => [file.id, file]));
assert.equal(byId.size, files.length);
const samples = { D: [], R: [] };
const seen = new Set();
for (const { seat, reports } of records) {
  assert(parties.has(seat) && !seen.has(seat));
  seen.add(seat);
  // Exclude the whole seat when any amendment is present.
  if (reports.length !== 1 || reports[0].type !== "Annual") continue;
  const id = reports[0].url.match(/\/2024\/(\d+)\.pdf$/)[1];
  const file = byId.get(id);
  assert.equal(file.type, "Annual");
  if (file.status === "check-scan" || file.status === "review") continue;
  assert(file.status === "candidates" && file.bands.length);
  // Estimate only when all amounts have two endpoints and at least one asset has a value.
  if (file.bands.some(b => b.status !== "range" && b.status !== "None")) continue;
  const ranges = file.bands.filter(b => b.status === "range");
  if (!ranges.some(b => b.kind === "asset")) continue;
  let low = 0, high = 0;
  for (const b of ranges) {
    assert(b.low > 0 && b.high >= b.low);
    assert(["asset", "liability"].includes(b.kind));
    low += b.kind === "asset" ? b.low : -b.high;
    high += b.kind === "asset" ? b.high : -b.low;
  }
  samples[parties.get(seat)].push([low, (low + high) / 2, high]);
}
assert.equal(seen.size, parties.size);

function summarize(rows) {
  // Each scenario has its own ranking. Averaging two group medians would be incorrect.
  const scenarios = [0, 1, 2].map(i => rows.map(r => r[i]).sort((a, b) => a - b));
  const n = rows.length;
  return {
    reports: n,
    median: scenarios.map(v => (v[Math.floor((n - 1) / 2)] + v[Math.floor(n / 2)]) / 2),
    million: scenarios.map(v => v.filter(balance => balance >= 1000000).length),
  };
}
const results = { D: summarize(samples.D), R: summarize(samples.R) };
// Cross-checked with the second PDF reader and opening-day party affiliations.
assert.deepEqual(results, {
  D: { reports: 82, median: [170020, 1296033.25, 2220499.5], million: [24, 43, 50] },
  R: { reports: 94, median: [580575.5, 1397254, 2632499], million: [36, 57, 69] },
});
writeFileSync("src/static/house-assets.json", JSON.stringify(results, null, 2) + "\n");
