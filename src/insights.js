// One entry per insight page (/insights/<slug>). The index lists them as cards; each page reads its datasets from the
// shared data load and is prerendered with its own title and description so a link shares well.
// `published` (YYYY-MM-DD) is the first day the page was live. It feeds the Article structured data and insights.json,
// which the kadoa.com/insights hub reads to list this site's insights next to the other sites'.
// `format` is "research" for a multi-chart analysis with a method section, "chart" for one chart with a short lede. The
// hub shows it as a badge and filter.
export const INSIGHTS = [
  {
    slug: "trump-stocks-2026",
    published: "2026-12-27",
    format: "research",
    title: "Trump's 2026 trading year",
    summary: "The stocks in his accounts gained an estimated $87 million, close to what the S&P 500 would have made. His Trump Media shares and World Liberty tokens lost $3.4 billion.",
    seoTitle: "Trump's Stock Trades, Gains and Losses in 2026",
    seoDescription: "What Trump's accounts bought and sold in 2026, and the estimated gain or loss by day and by company, from 9,967 trades in his financial disclosures.",
  },
  {
    slug: "pacs-members-of-congress",
    published: "2026-12-23",
    format: "research",
    title: "The top donors to Congress, 2025–2026",
    summary: "Companies, unions and other groups donate through funds called PACs. We ranked them by how many sitting members they gave to since January 2025. The Realtors reached 500 of 533.",
    seoTitle: "Top Donors to Congress: PACs Ranked by Members Reached",
    seoDescription: "Company, union and trade group PACs ranked by how many of the 533 members of Congress they gave to since January 2025, by party, from FEC records.",
  },
  {
    slug: "congress-vs-sp500",
    published: "2026-12-22",
    format: "research",
    title: "Stocks bought by Congress did no better than the S&P 500",
    summary: "A year after 30,309 purchases since 2014, the stocks had returned 15.6% on average and the S&P 500 16.2%.",
    seoTitle: "Do Members of Congress Beat the S&P 500?",
    seoDescription: "How the stocks members of Congress bought since 2014 did against the S&P 500 one year later, for 154 members, with a comparison to random picks.",
  },
  {
    slug: "congress-demographics",
    ogImage: "og/congress-demographics.png?v=3",
    ogImageAlt: "The three largest gaps from the US public in January 2025, in percentage points for Democrats and Republicans respectively. Women −9.0 and −36.2, non-Hispanic White members −2.7 and +33.9, Protestants +2.4 and +28.1.",
    published: "2026-12-16",
    format: "chart",
    title: "How closely does Congress reflect the US population?",
    summary: "We compared Congress with the US public by age, gender, race and ethnicity, religion and education.",
    seoTitle: "How Representative Is Congress? Demographics by Party",
    seoDescription: "Compare the House and Senate with the US public by religion, race, ethnicity, gender, age and education in January 2025.",
  },
  {
    slug: "ai-donations-huang-hearing",
    published: "2026-12-08",
    format: "research",
    title: "AI company donations to the senators who questioned Jensen Huang",
    summary: "Employees and PACs of seven AI companies gave $1.19 million to 22 of the 23 senators before the hearing. Anthropic employees gave the most, $578,600.",
    seoTitle: "AI Company Donations to Senators at Huang's Hearing",
    seoDescription: "What employees and PACs of Anthropic, OpenAI, Nvidia, Google and other AI companies gave to the 23 senators who questioned Jensen Huang.",
  },
  {
    slug: "trump-nvidia",
    published: "2026-11-24",
    format: "research",
    title: "Who in Washington owns and trades Nvidia stock",
    summary: "Trump held $12.5 million to $58 million of Nvidia at the end of last year and traded it 43 times since. 41 members of Congress traded it too.",
    seoTitle: "Members of Congress and Trump: Nvidia Shares and Trades",
    seoDescription: "The 41 members of Congress who traded Nvidia shares (NVDA) since January 2025, and Trump's Nvidia holding and 43 trades this year.",
  },
  {
    slug: "congress-generations",
    published: "2026-11-12",
    format: "research",
    title: "Gen X will outnumber Boomers in Congress for the first time",
    summary: "The Congress elected in November 2026 has 228 Gen X members and 181 Boomers. Boomers still hold 51% of decided Senate seats, down from 62%.",
    seoTitle: "Generations in Congress After the 2026 Midterms",
    seoDescription: "Gen X outnumbers Boomers in the Congress elected in 2026, 228 to 181. Each generation's share of Senate and House seats since 1945.",
  },
  {
    slug: "trump-trades",
    published: "2026-11-05",
    format: "research",
    title: "Trump's accounts made more trades than all of Congress combined",
    summary: "31,877 disclosed trades since January 2025, against 21,640 by all of Congress, spread across hundreds of stocks.",
    seoTitle: "Trump's Stock Trades vs Congress",
    seoDescription: "Trump's accounts made 31,877 disclosed trades from January 2025 to August 2026. All of Congress made 21,640.",
  },
  {
    slug: "committee-trades",
    published: "2026-10-20",
    format: "research",
    title: "Trading the companies their committees oversee",
    summary: "54 members of Congress traded stocks in companies their committees oversee since January 2025.",
    seoTitle: "Members of Congress Trading Stocks They Oversee",
    seoDescription: "54 members of Congress or their families traded shares over 21 months in companies overseen by a committee the member sits on.",
    ogImage: "og/committee-trades.png",
    ogImageAlt: "House and Senate seating diagrams with one dot per member: 40 House members and 14 senators traded stocks in companies their committees oversee.",
  },
  {
    slug: "weekly-trading",
    published: "2026-10-01",
    format: "chart",
    title: "Weekly buying and selling",
    summary: "Weekly purchases minus sales by members of Congress, alongside the S&P 500.",
    seoTitle: "Stock Trading by Members of Congress, Week by Week",
    seoDescription: "How many stocks members of Congress buy and sell each week, next to the S&P 500. From House and Senate trade reports, updated daily.",
  },
  {
    slug: "lobbying-vs-market-cap",
    published: "2026-10-08",
    format: "chart",
    title: "Lobbying spend vs market cap",
    summary: "What companies spent on federal lobbying in 2025, against their size.",
    seoTitle: "Company Lobbying Spend vs Market Cap, 2025",
    seoDescription: "Lobbying in 2025 against market cap for 543 US companies traded by members of Congress. Tech spends the least for its size, defense the most.",
  },
];
export const insightBySlug = (slug) => INSIGHTS.find((i) => i.slug === slug);
// The newest insight, announced in a banner under the navigation on every page but its own. Point it at the next
// insight when one ships, or set it to null to take the banner down. The text is written for the banner: about 50
// characters with the number first, so it fits a phone in one or two lines.
export const ANNOUNCED = {
  slug: "trump-stocks-2026",
  text: "Trump's 2026 trading year: about $87M up on stocks",
};
