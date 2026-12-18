// Pew Research Center, Faith on the Hill (Jan 2, 2025), national and party tables.
// Each row is [label, US percentage, Democratic count, Republican count, Senate count].
// Keep rounded public survey results separate from exact member counts.
export const groups = [
  {
    name: "Religion", base: "US adults", seats: [262, 270],
    href: "https://www.pewresearch.org/religion/2025/01/02/faith-on-the-hill-2025/",
    rows: [
      ["No religious affiliation", 28, 2, 1, 0],
      ["Protestant", 40, 111, 184, 58],
      ["Catholic", 20, 83, 67, 24],
      ["Jewish", 2, 29, 3, 9],
      ["Latter-day Saint", 1, 0, 9, 3],
      ["Orthodox Christian", 1, 2, 4, 0],
      ["Muslim", 1, 4, 0, 0],
      ["Hindu", 1, 4, 0, 0],
      ["Buddhist", 1, 3, 0, 1],
      ["Messianic Jewish", null, 0, 1, 0],
      ["Unitarian Universalist", null, 3, 0, 0],
      ["Humanist", null, 1, 0, 0],
      ["Something else", 3, 0, 0, 0],
      ["Unknown or no answer", 2, 20, 1, 4],
    ],
  },
  {
    name: "Race and ethnicity", base: "US population", seats: [262, 271],
    href: "https://www.pewresearch.org/short-reads/2025/01/21/119th-congress-brings-new-growth-in-racial-ethnic-diversity-to-capitol-hill/",
    // July 2024 resident estimates, age 999 (all ages), divided by TOT_POP.
    // NHWA, H, NHBA, NHAA, NHIA, NHTOM + NHNA. Round after combining sexes.
    // Pew: 117 D, 22 R. CRS: 5 Black, 3 Native and 2 Asian Republicans
    // (5 Asian/Pacific Islander Republicans less 3 nonvoting delegates).
    // The remaining 12 are Hispanic. All five overlapping members are Democrats.
    // Count three Black/Hispanic members as Hispanic and two Black/Asian
    // members as multiracial. Pew's original counts remain in the chamber view.
    rows: [
      ["White, non-Hispanic", 57.5, 145, 249, 83],
      ["Hispanic", 20, 41, 12, 7],
      ["Black", 12.6, 56, 5, 5],
      ["Asian", 6.5, 17, 2, 3],
      ["Native American", 0.7, 1, 3, 1],
      ["Multiracial or other", 2.7, 2, 0, 0],
    ],
  },
  {
    name: "Gender", base: "US adults aged 25+", seats: [262, 271],
    href: "https://www.pewresearch.org/short-reads/2025/02/21/women-account-for-28-of-lawmakers-in-the-119th-congress-unchanged-from-the-last-congress/",
    rows: [["Women", 51, 110, 40, 25], ["Men", 49, 152, 231, 74]],
  },
  {
    // Jan 3, 2025 voting roster, using the party affiliation on that day.
    // Census NC-EST2025-AGESEX-RES, SEX=0, AGE=25..100, July 1, 2025.
    name: "Age", base: "US adults aged 25+", seats: [262, 271],
    href: "https://www.census.gov/data/tables/time-series/demo/popest/2020s-national-detail.html",
    rows: [
      ["Ages 25–39", 29, 22, 16, 2],
      ["Ages 40–49", 18, 51, 55, 10],
      ["Ages 50–64", 26, 91, 122, 38],
      ["Ages 65+", 27, 98, 78, 49],
    ],
  },
];

// The detailed rows overlap for five multiracial House members. Pew publishes
// chamber counts for these groups. Do not infer their party from names.
// [label, US percentage, Congress, Senate]
export const raceByChamber = [
  ["White, non-Hispanic", 58, 394, 83],
  ["Black", 14, 66, 5],
  ["Hispanic", 20, 53, 7],
  ["Asian American", 6, 21, 3],
  ["Native American", 1, 4, 1],
];

export function values(row, [d, r], chamber = false) {
  const [, us, dem, rep] = row;
  const senate = row.at(-1);
  const total = row.length === 4 ? row[2] : dem + rep;
  const house = total - senate;
  const houseSeats = d + r - 99;
  return [
    { label: "US", percent: us },
    { label: "Congress", count: total, percent: 100 * total / (d + r) },
    ...(chamber ? [
      { label: "House", count: house, percent: 100 * house / houseSeats },
      { label: "Senate", count: senate, percent: 100 * senate / 99 },
    ] : [
      { label: "Democrats", count: dem, percent: 100 * dem / d },
      { label: "Republicans", count: rep, percent: 100 * rep / r },
    ]),
  ];
}
// Pew reports small public shares as below 1% (null).
export const pct = (n) => n === null ? "<1%" : Number(n.toFixed(1)) + "%";

// Binary categories have equal and opposite gaps. Count each pair once.
export const representationGaps = groups.flatMap(({ rows, seats, base }) =>
    rows.filter(([, us], index) => us != null && (rows.length !== 2 || index === 0))
      .map(row => {
        const [us, , ...parties] = values(row, seats);
        const largest = Math.max(...parties.map(party => Math.abs(party.percent - us.percent)));
        return { title: row[0], base, us, parties, largest };
      })
  ).sort((a, b) => b.largest - a.largest).slice(0, 5);

// Percentages, not seat counts. CRS R48535 gives rounded shares at each
// threshold. ACS 2024 B15003 (022–025) rounds to 37% and 15% nationally.
const degreeShares = [
  [37, 15], // US residents aged 25+
  [96, 66], // House
  [99, 78], // Senate
];
// Opening-day voting seats. The chamber percentages are rounded at source.
export const combinedEducation = (house, senate) => (434 * house + 99 * senate) / 533;

export const education = {
  name: "Education",
  base: "US adults aged 25+",
  rows: [
    ["No bachelor’s degree", ...degreeShares.map(([bachelors]) => 100 - bachelors)],
    ["Bachelor’s only", ...degreeShares.map(([bachelors, graduate]) => bachelors - graduate)],
    ["Graduate or professional degree", ...degreeShares.map(([, graduate]) => graduate)],
  ],
};
