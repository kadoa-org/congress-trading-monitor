// bun scripts/district-demographics.mjs [directory of cached input files]
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { groups } from "../src/static/demographics.js";

const census = "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/1YRData/acsdt1y2024-";
const roster = "https://unitedstates.github.io/congress-legislators/legislators-";
const day = "2025-01-03";
const states = `01 AL Alabama
02 AK Alaska
04 AZ Arizona
05 AR Arkansas
06 CA California
08 CO Colorado
09 CT Connecticut
10 DE Delaware
12 FL Florida
13 GA Georgia
15 HI Hawaii
16 ID Idaho
17 IL Illinois
18 IN Indiana
19 IA Iowa
20 KS Kansas
21 KY Kentucky
22 LA Louisiana
23 ME Maine
24 MD Maryland
25 MA Massachusetts
26 MI Michigan
27 MN Minnesota
28 MS Mississippi
29 MO Missouri
30 MT Montana
31 NE Nebraska
32 NV Nevada
33 NH New Hampshire
34 NJ New Jersey
35 NM New Mexico
36 NY New York
37 NC North Carolina
38 ND North Dakota
39 OH Ohio
40 OK Oklahoma
41 OR Oregon
42 PA Pennsylvania
44 RI Rhode Island
45 SC South Carolina
46 SD South Dakota
47 TN Tennessee
48 TX Texas
49 UT Utah
50 VT Vermont
51 VA Virginia
53 WA Washington
54 WV West Virginia
55 WI Wisconsin
56 WY Wyoming`.split("\n").map(line => ({ fips: line.slice(0, 2), code: line.slice(3, 5), name: line.slice(6) }));

async function input(file, url) {
  if (process.argv[2]) return readFile(process.argv[2] + "/" + file, "utf8");
  const response = await fetch(url);
  if (!response.ok) throw Error(url + " " + response.status);
  return response.text();
}

async function table(id) {
  const data = await input(id + ".dat", census + id + ".dat");
  const [header, ...rows] = data.trim().split(/\r?\n/);
  const estimates = header.split("|").map((key, i) => key.includes("_E") ? i : 0).filter(Boolean);
  return new Map(rows.filter(row => /^(0100000|0400000|5001900)US/.test(row)).map(row => {
    const fields = row.split("|");
    return [fields[0].slice(9), [null, ...estimates.map(i => Number(fields[i]))]];
  }));
}
const [age, race] = await Promise.all(["b01001", "b03002"].map(table));
function shares(id) {
  const a = age.get(id), r = race.get(id);
  assert.equal(a[1], r[1]);
  // B01001, male age bands 25–29 through 85+, followed by female bands 24 columns later.
  const sum = (start, end) => a.slice(start, end + 1).reduce((n, v) => n + v, 0);
  const women = sum(35, 49), adults = sum(11, 25) + women;
  const bands = [[11, 13], [14, 15], [16, 19], [20, 25]].map(([lo, hi]) => sum(lo, hi) + sum(lo + 24, hi + 24));
  // Non-Hispanic race groups, Hispanic of any race. Combine Pacific Islander, other and multiracial.
  const races = [r[3], r[12], r[4], r[6], r[5], r[7] + r[8] + r[9]];
  assert.equal(races.reduce((s, n) => s + n), r[1]);
  const values = [...races.map(n => n / r[1]), ...[women, adults - women, ...bands].map(n => n / adults)];
  assert(values.every(n => n >= 0 && n <= 1));
  return values.map(n => Math.round(n * 1000) / 10);
}
const seats = new Map();
const active = t => t.start <= day && day < t.end;
for (const file of ["historical", "current"]) {
  const people = JSON.parse(await input(file + ".json", roster + file + ".json"));
  for (const person of people) {
    const term = person.terms.find(active);
    if (!term || !states.some(s => s.code === term.state)) continue;
    const party = (term.party_affiliations?.find(active) ?? term).party[0];
    const birthday = person.bio.birthday;
    const member = { name: person.name.official_full, party, age: 2025 - Number(birthday.slice(0, 4)) - Number(birthday.slice(5) > "01-03") };
    const key = term.state + (term.type === "rep" ? term.district : "");
    if (!seats.has(key)) seats.set(key, []);
    seats.get(key).push(member);
  }
}
const totals = { D: [], R: [] };
function seat(key, values, count) {
  const members = seats.get(key) ?? [];
  assert.equal(members.length, count - Number(key === "FL1" || key === "WV"), key);
  for (const member of members) totals[member.party === "I" ? "D" : member.party].push(values);
  return { members, values };
}
const areas = states.map(({ code, name, fips }) => {
  const districts = [...age.keys()].filter(id => id.length === 4 && id.startsWith(fips)).sort().map(id => {
    const number = Number(id.slice(2));
    return { number, ...seat(code + number, shares(id), 1) };
  });
  return { name, code, ...seat(code, shares(fips), 2), districts };
}).sort((a, b) => a.name.localeCompare(b.name));
assert.equal(areas.flatMap(s => s.districts).length, 435);
assert.deepEqual([totals.D.length, totals.R.length], groups[1].seats);
const averages = [totals.D, totals.R].map(rows => rows[0].map((_, i) =>
  Math.round(10 * rows.reduce((n, row) => n + row[i], 0) / rows.length) / 10));
assert.equal(averages[0].length, groups.slice(1).flatMap(group => group.rows).length);
await writeFile(new URL("../src/static/district-demographics.json", import.meta.url), JSON.stringify(areas) + "\n");
const overview = { states: areas.map(s => [s.code, s.name]), us: shares(""), averages };
await writeFile(new URL("../src/static/district-overview.json", import.meta.url), JSON.stringify(overview) + "\n");
