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
      ["Unknown or no answer", 2, 20, 1, 4],
    ],
  },
  {
    name: "Race and ethnicity", base: "US population", seats: [262, 271],
    href: "https://www.pewresearch.org/short-reads/2025/01/21/119th-congress-brings-new-growth-in-racial-ethnic-diversity-to-capitol-hill/",
    // 139 members, 84% Democratic. Only 117 of 139 rounds to 84%.
    rows: [
      ["White, non-Hispanic", 58, 145, 249, 83],
      ["All other groups", 42, 117, 22, 16],
    ],
  },
  {
    name: "Gender", base: "US adults aged 25+", seats: [262, 271],
    href: "https://www.pewresearch.org/short-reads/2025/02/21/women-account-for-28-of-lawmakers-in-the-119th-congress-unchanged-from-the-last-congress/",
    rows: [["Women", 51, 110, 40, 25], ["Men", 49, 152, 231, 74]],
  },
];

// The detailed rows overlap for five multiracial House members. Pew publishes
// chamber counts for these groups. Do not infer their party from names.
// [label, US percentage, Congress, Senate]
export const raceByChamber = [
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
export const pct = (n) => Number(n.toFixed(1)) + "%";
