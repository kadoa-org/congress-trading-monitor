import React from "react";
import { cleanAssetName, Link } from "../ui";

// Everything a filing says about one trade, as a summary list: opened from a trade row in the activity and trade tables.

const OWNERS = { SP: "Spouse", SPOUSE: "Spouse", DC: "Dependent child", CHILD: "Dependent child", JT: "Joint account", JOINT: "Joint account", DJ: "Dependent joint account", SELF: "The filer" };
const FORMS = { PTR: "Periodic transaction report", "278-T": "Form 278-T" };
const LATE_AFTER_DAYS = 45;

export const fmtDay = (iso) =>
  iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : null;

const fmtPct = (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%`;

function role(t) {
  if (t.chamber) {
    const chamber = t.chamber === "senate" ? "Senator" : "Representative";
    return [chamber, t.party && t.state ? `${t.party}-${t.state}` : t.party || t.state].filter(Boolean).join(", ");
  }
  return [t.office, t.agency].filter(Boolean).join(", ") || null;
}

function filedLine(t) {
  const day = fmtDay(t.filing_date);
  if (!day || t.days_to_file == null) return day;
  const lag = `${t.days_to_file} day${t.days_to_file === 1 ? "" : "s"} after the trade`;
  return t.is_late ? `${day}, ${lag} (late: the limit is ${LATE_AFTER_DAYS} days)` : `${day}, ${lag}`;
}

export default function TradeDetails({ t }) {
  const owner = t.owner ? OWNERS[String(t.owner).toUpperCase()] ?? t.owner : null;
  const asset = cleanAssetName(t.asset_name);
  const senate = t.doc_url?.includes("efdsearch.senate.gov");
  const rows = [
    ["Filer", <>{t.filer_id ? <Link to={`/filer/${t.filer_id}`}>{t.filer_name}</Link> : t.filer_name}{role(t) && <span className="trade-details__hint">{role(t)}</span>}</>],
    ["Asset", <>{asset || t.ticker}{t.ticker && <span className="trade-details__hint"><Link to={`/ticker/${t.ticker}`}>{t.ticker} trades</Link></span>}</>],
    ["Transaction", t.transaction_type],
    ["Amount", t.amount_range_label?.replace(/\s-\s/, " to ")],
    ["Owner", owner],
    ["Traded", fmtDay(t.transaction_date)],
    ["Filed", filedLine(t)],
    ["Since the trade", t.ret_since == null ? null : `Stock ${fmtPct(t.ret_since)}${t.excess_since == null ? "" : `, ${fmtPct(t.excess_since)} against the S&P 500`}`],
    ["Note on the filing", t.comment],
    [
      "Source",
      t.doc_url && (
        <>
          <a className="govuk-link" href={t.doc_url} target="_blank" rel="noopener noreferrer">
            {FORMS[t.filing_type] ?? "Original filing"} (opens in new tab)
          </a>
          {senate && <span className="trade-details__hint">The Senate site asks you to accept its terms first.</span>}
        </>
      ),
    ],
  ].filter(([, value]) => value != null && value !== "");
  return (
    <dl className="govuk-summary-list govuk-summary-list--no-border trade-details">
      {rows.map(([key, value]) => (
        <div className="govuk-summary-list__row" key={key}>
          <dt className="govuk-summary-list__key">{key}</dt>
          <dd className="govuk-summary-list__value">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
