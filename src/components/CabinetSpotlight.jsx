import React, { useMemo } from "react";
import { DataTable } from "../kit";
import { fmtInt, fmtUSD, Link, RowLink, SectionHeader } from "../ui";
import { FilerAvatar } from "./TablePrimitives";

// Executive branch officials with trades since the 2025 inauguration, largest estimated volume first. The figures are
// the pipeline's totals per official and administration (filers.json `byAdmin`), counted over every trade.
export default function CabinetSpotlight({ filers }) {
  const spotlight = useMemo(() => {
    const officials = filers
      .filter((f) => f.cabinet)
      .map((f) => ({ ...f, name: f.full_name, ...f.byAdmin.trump2 }))
      .sort((a, b) => b.volume - a.volume);
    const sum = (key) => officials.reduce((total, o) => total + o[key], 0);
    return { officials, totalTrades: sum("trades"), totalVol: sum("volume") };
  }, [filers]);

  if (spotlight.officials.length === 0) return null;

  return (
    <div>
      <SectionHeader
        title="Cabinet activity"
        subtitle={`${fmtInt(spotlight.officials.length)} officials, ${fmtInt(spotlight.totalTrades)} trades, an estimated ${fmtUSD(spotlight.totalVol)} since January 20, 2025.`}
        right={<Link to="/filers?admin=trump2&branch=executive">See all</Link>}
      />
      <DataTable
        columns={[
          {
            key: "rank",
            header: "#",
            width: 36,
            align: "right",
            render: (o) => <span style={{ color: "var(--dk-muted)" }}>{o._rank}</span>,
          },
          {
            key: "official",
            header: "Official",
            clamp: true,
            width: "24%",
            render: (o) => (
              <RowLink
                to={`/filer/${o.id}`}
                className="flex items-center gap-2.5 min-w-0 no-underline"
                style={{ color: "var(--dk-ink)" }}
              >
                <FilerAvatar filer={o} size={28} />
                <span className="min-w-0">
                  <span style={{ display: "block", fontWeight: 500 }}>{o.name}</span>
                  <span className="dk-hint">{o.level || "Official"}</span>
                </span>
              </RowLink>
            ),
          },
          {
            key: "agency",
            header: "Agency",
            hideBelow: "sm",
            render: (o) => <span style={{ color: "var(--dk-muted)" }}>{o.agency || "Not stated"}</span>,
          },
          { key: "trades", header: "Trades", align: "right", render: (o) => fmtInt(o.trades) },
          {
            key: "mix",
            header: "Buy / Sell",
            align: "right",
            hideBelow: "sm",
            render: (o) => {
              const netBias = o.trades ? ((o.buys - o.sells) / o.trades) * 100 : 0;
              return (
                <>
                  <span className="dk-pos">{o.buys}</span>
                  <span style={{ color: "var(--dk-muted)" }}>/</span>
                  <span className="dk-neg">{o.sells}</span>
                  <span style={{ color: "var(--dk-muted)", marginLeft: 6 }}>
                    {netBias > 20 ? "↑" : netBias < -20 ? "↓" : "•"}
                  </span>
                </>
              );
            },
          },
          { key: "volume", header: "Est. volume", align: "right", render: (o) => fmtUSD(o.volume) },
        ]}
        rows={spotlight.officials.slice(0, 10).map((o, i) => ({ ...o, _rank: i + 1 }))}
        rowKey={(o) => o.id}
      />
    </div>
  );
}
