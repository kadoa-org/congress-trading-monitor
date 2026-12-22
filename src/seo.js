// Page titles, shared by the prerendered pages (scripts/prerender.mjs) and client-side navigation (src/App.jsx).
export const TITLES = {
  overview: "Congress Stock Tracker: Trades by Members and Officials",
  filers: "Members of Congress and Officials Who Trade Stocks",
  tickers: "Stocks Most Traded by Members of Congress",
  trades: "Latest Congress Stock Trades, Updated Daily",
  insights: "Insights on Congress Stock Trading",
  lobbying: "Congress Stock Trades and Company Lobbying",
  about: "About the Congress Stock Trades Data",
};
const MAX_TITLE = 60;
const longest = (...titles) => titles.find((t) => t.length <= MAX_TITLE) ?? titles.at(-1);

export const filerTitle = (f) =>
  longest(`${f.full_name} Stock Trades and Estimated Portfolio`, `${f.full_name} Stock Trades`);

export const tickerTitle = (ticker, company) =>
  longest(
    ...(company ? [`${company} (${ticker}) Stock Trades by Members of Congress`, `${company} (${ticker}) Congress Stock Trades`] : []),
    `${ticker} Stock Trades by Members of Congress`,
  );

// Which stock pages search engines may index. A page for a stock one or two people traded years ago says nothing the
// filing does not, and 3 in 4 stock pages never appeared in search. Indexed: traded by three or more people, or five
// or more trades with one published in the past year. The others stay online, linked and `noindex, follow`.
const YEAR_MS = 365 * 86_400_000;
export const isIndexedTicker = (t, now = Date.now()) =>
  t.filer_count >= 3 || (t.trade_count >= 5 && now - Date.parse(t.latest) <= YEAR_MS);
