import React, { useMemo } from "react";
import { DataTable, Tag } from "../kit";
import { bestAssetNameByTicker, cleanAssetName, fmtAmountRange, Link } from "../ui";
import { FilerAvatar } from "./TablePrimitives";
import { TickerBadge } from "./TickerBadge";
import TradeDetails, { fmtDay } from "./TradeDetails";

// The newest filings, newest first. A row opens the trade's details.

export default function LatestActivity({ trades, limit = 12 }) {
  const rows = useMemo(() => {
    return [...trades]
      .filter((t) => t.filing_date)
      .sort((a, b) => (a.filing_date < b.filing_date ? 1 : a.filing_date > b.filing_date ? -1 : 0))
      .slice(0, limit);
  }, [trades, limit]);
  const bestNames = useMemo(() => bestAssetNameByTicker(trades), [trades]);

  if (!rows.length) return null;

  const columns = [
    {
      key: "filer",
      header: "Filer",
      clamp: true,
      width: "42%",
      render: (t) => {
        const fullAsset = bestNames.get(t.ticker) || cleanAssetName(t.asset_name) || "";
        return (
          <span className="flex items-start gap-2 min-w-0">
            <FilerAvatar filer={{ full_name: t.filer_name, chamber: t.chamber, branch: t.branch }} size={24} />
            <span className="min-w-0">
              <span className="block">
                {t.filer_id ? <Link to={`/filer/${t.filer_id}`}>{t.filer_name}</Link> : t.filer_name}
              </span>
              <span className="flex items-center gap-1.5 min-w-0" style={{ marginTop: 1 }}>
                {t.ticker && <TickerBadge ticker={t.ticker} size="sm" />}
                <span className="dk-hint truncate" title={fullAsset}>
                  {fullAsset}
                </span>
              </span>
            </span>
          </span>
        );
      },
    },
    {
      key: "side",
      header: "Side",
      render: (t) => {
        const tt = (t.transaction_type || "").toLowerCase();
        const isBuy = tt.includes("urchase") || tt === "p";
        const isSell = tt.includes("ale") || tt === "s";
        return <Tag tone={isBuy ? "green" : isSell ? "red" : "grey"}>{isBuy ? "Buy" : isSell ? "Sell" : "Other"}</Tag>;
      },
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      render: (t) => (
        <span style={{ whiteSpace: "nowrap" }} title={t.amount_range_label || undefined}>
          {fmtAmountRange(t)}
        </span>
      ),
    },
    {
      key: "spy",
      header: "vs SPY",
      align: "right",
      hideBelow: "sm",
      headerHint: "How the stock did against the S&P 500 since the trade",
      render: (t) =>
        t.excess_since == null ? (
          <span className="govuk-visually-hidden">No price data</span>
        ) : (
          <span className={t.excess_since >= 0 ? "dk-pos" : "dk-neg"}>
            {t.excess_since >= 0 ? "+" : ""}
            {t.excess_since.toFixed(1)}%
          </span>
        ),
    },
    {
      key: "filed",
      header: "Filed",
      align: "right",
      hideBelow: "sm",
      render: (t) => <span style={{ color: "var(--dk-muted)", whiteSpace: "nowrap" }}>{fmtDay(t.filing_date)}</span>,
    },
  ];

  return <DataTable columns={columns} rows={rows} rowKey={(t) => t.id} expand={(t) => <TradeDetails t={t} />} />;
}
