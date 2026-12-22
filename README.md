# Congress Trading Monitor

**Live demo: [kadoa.com/congress](https://www.kadoa.com/congress/)**

[![Overview page: congressional stock trades in the last 30 days, headline figures and the most active traders](docs/screenshot.png)](https://www.kadoa.com/congress)

Dashboard and open dataset of stock trades disclosed by US senators, representatives and senior executive branch officials under the STOCK Act.

The trades come from three official sources: the House Clerk's financial disclosures, the Senate's eFD system and the Office of Government Ethics (OGE).

## What's in the data

- Trades since 2012: who, which asset, bought or sold, amount range, and days from trade to report
- Each trade once: reports filed again and amendments replace the earlier version
- Late flags for trades reported more than 45 days after they were made
- Returns since the trade for listed shares, against the S&P 500

The current counts and what is missing are in `public/data/stats.json` and on the [About page](https://www.kadoa.com/congress/about). The largest gaps: many House reports filed on paper before 2025, Senate paper reports, and executive branch reports that OGE only sends on request.

## Quick start

```bash
bun install && bun run dev
```

Open [http://localhost:5183](http://localhost:5183)

## Pages

- **Overview**: the past 30 days, the most active traders and the latest trades
- **Politicians** and **Stocks**: every person and every ticker, each with its own page
- **Trades**: the newest trades, with filters
- **Insights**: charts and analyses
- Command palette (Cmd+K) to find a person or a ticker

## Data

The site reads static JSON files from `public/data/`; there is no backend. `bun run build` prerenders every page.

Ticker pages with few trades carry `noindex` and are left out of the sitemap. The rule is `isIndexedTicker` in `src/seo.js`: at least 3 people, or at least 5 trades with one published in the past year.

## Data sources

All data is parsed from publicly available STOCK Act disclosures: the House Clerk's Financial Disclosure portal, the Senate eFD system, and the Office of Government Ethics for the executive branch. These are public records under the Ethics in Government Act.

We use [kadoa.com](https://kadoa.com) to collect, parse, and normalize the filings at scale. Need the full historical dataset with continuous updates? [Get in touch](https://www.kadoa.com/contact/sales).

## License

MIT, see [LICENSE](LICENSE).

The disclosure data is sourced from public filings and provided for research and educational purposes.
