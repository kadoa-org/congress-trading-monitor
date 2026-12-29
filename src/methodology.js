import { fmtInt } from "./ui";

// Rules and calculations shown on the About page, one collapsible item each. The coverage counts come with the data
// (stats.json `coverage`).
export const methods = (stats) => {
  const { unreadScans, onlyUnread, readScans, oge } = stats?.coverage ?? {};
  return [
    ...(unreadScans ? [{
      id: "coverage",
      title: "What is missing",
      body: [
        `House, before 2025: ${fmtInt(unreadScans.reports)} reports filed on paper by ${fmtInt(unreadScans.members)} people are not yet read. Their trades are missing from every total. The page of each person concerned says how many.`,
        ...(onlyUnread.length ? [`${fmtInt(onlyUnread.length)} people have no page yet, because none of the trades in their paper reports are read: ${onlyUnread.map((p) => `${p.name} (${p.reports})`).join(", ")}. The number of reports is in brackets, and some of them may state that there was nothing to report.`] : []),
        `Executive branch, ${oge.year}: the Office of Government Ethics lists ${fmtInt(oge.reports)} transaction reports, but only ${fmtInt(oge.reports - oge.requestOnly)} can be downloaded. The other ${fmtInt(oge.requestOnly)} must be requested one by one, and their trades are not included.`,
        "Senate: reports filed on paper are not included.",
        ...(readScans?.reports ? [`${fmtInt(readScans.reports)} House reports filed on paper were read from the scan by software. A report is included when at least 95% of its rows could be read; ${fmtInt(readScans.unreadRows)} rows in them are missing. When we compared 260 rows with the scans, every trade type, date and amount was right.`] : []),
      ],
    }] : []),
    {
      title: "Limits",
      body: [
        "Members can report a trade up to 45 days after making it, so recent weeks are incomplete.",
        "Amounts are disclosed as ranges, not exact values. We estimate with the middle of the range. For open ranges such as \"over $1,000,000\" we use the lowest value. The four figures at the top of the overview count the trades members of Congress disclosed in the past 30 days, by the date of the report.",
        "Extraction can make mistakes. Check the linked filing before relying on a trade.",
      ],
    },
    {
      title: "Disclosure deadlines",
      body: [
        "Members of Congress must report a trade within 30 days of learning of it, and no later than 45 days after it. Neither chamber allows extensions.",
        "Executive branch officials file OGE Form 278-T on the same rules. Agencies can grant extensions, which we cannot see.",
      ],
      sources: [
        ["House disclosure FAQs", "https://ethics.house.gov/faqs-about-financial-disclosure/"],
        ["Senate ethics FAQs", "https://www.ethics.senate.gov/public/index.cfm/ethics-faqs"],
        ["OGE disclosure FAQs", "https://www2.oge.gov/web/OGE.nsf/publicresources_disclosure-faq"],
      ],
    },
    {
      title: "Late reports",
      body: "A trade is late when it was reported more than 45 days after it was made. For officials we count to the day they signed the report, not the day it was published. One report can contain several late trades. Late does not mean a rule was broken.",
    },
    {
      title: "Corrected reports",
      body: "When a report repeats or corrects an earlier one, each trade counts once, in its latest version. Trades a member marked as deleted are left out.",
    },
    {
      title: "Returns against the S&P 500",
      body: "A trade's return runs from its closing price on the trade date to the latest close. We subtract the S&P 500's (SPY) return over the same days. Only shares have a return: options, bonds, funds and preferred stock do not. Returns are not annualized.",
    },
    {
      title: "Averages and estimated portfolios",
      body: "A stock's average counts every purchase of its shares equally. A person's return weights each purchase by its estimated amount. Estimated portfolios assume nothing was sold. They are estimates, not actual holdings.",
    },
    {
      id: "lobbying",
      title: "Lobbying",
      body: [
        "A company lobbies on a bill. The bill goes to a committee. A member of that committee trades the stock within a year. That trade counts. Funds are not counted.",
        "This member: the share of their stock trades in companies lobbying their committees. All of Congress: the share of every member's trades in those same companies, for comparison. A match is not evidence of wrongdoing.",
        "Lobbying filings come from LDA.gov and bill referrals from govinfo.gov. Senate Office of Public Records cannot vouch for the data or analyses derived from these data after the data have been retrieved from LDA.gov.",
      ],
    },
  ];
};
