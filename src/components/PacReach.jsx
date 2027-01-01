import { useMemo, useState } from "react";
import data from "../static/pac-reach.json";
import { AboutData, ChartCard, DataTable } from "../kit";
import { FilterSearch } from "../kit/figures";
import { ExtLink, fmtInt, Link } from "../ui";
import { Bars, Key } from "./AiDonations";

// How many members of the 2025–2026 Congress each PAC gave to since January 2025. Every PAC in the FEC's files is ranked by the
// same rule, so none is picked by hand. A frozen analysis built from the FEC's bulk files.
const REP = "#d4351c", DEM = "#1d70b8", IND = "#4c2c92";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const dayLong = (s) => `${+s.slice(8, 10)} ${MONTHS[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
const usd = (v) => `$${fmtInt(v)}`;
const FEC = "https://www.fec.gov/data/browse-data/?tab=bulk-data";
const SHOWN = 30, COMPANIES = 20;

const { totalMembers, pacsGiving } = data;
const pacs = data.pacs.map(([name, kind, members, rep, ind, total, id], i) => ({ name, kind, members, rep, ind, dem: members - rep - ind, total, id, rank: i + 1 }));
const companies = pacs.filter((p) => p.kind === "Company");
const period = `${dayLong(data.from)} to ${dayLong(data.to)}`;
const PARTIES = [["Republicans", REP, false], ["Democrats", DEM, false], ["Independents", IND, false]];

// Tints for the kind of group, [background, text]. No red, blue or purple: those stand for the parties on this page.
const KINDS = {
  Company: ["#e6e7e8", "#383f43"],
  "Trade association": ["#cfe7da", "#00512b"],
  "Membership group": ["#fff0a8", "#574a00"],
  Union: ["#fbd9b8", "#6b3600"],
  Cooperative: ["#c6e9ea", "#0c4a4d"],
  "Leadership PAC": ["#eadfd3", "#4f3b26"],
  Other: ["#f3f2f1", "#484949"],
};
const KindTag = ({ kind }) => {
  const [background, color] = KINDS[kind] ?? KINDS.Other;
  return <span style={{ display: "inline-block", marginLeft: 4, padding: "1px 7px", fontSize: 14, lineHeight: 1.3, whiteSpace: "nowrap", background, color }}>{kind}</span>;
};

const PacBars = ({ rows, what, showKind }) => (
  <>
    <Key items={PARTIES} />
    <Bars
      scale={totalMembers}
      unit=""
      label={`Members of Congress each ${what} gave to, most first: ${rows.slice(0, 5).map((p) => `${p.name} ${p.members}`).join(", ")}.`}
      rows={rows.map((p) => ({
        key: p.id,
        name: showKind ? <>{p.name} <KindTag kind={p.kind} /></> : p.name,
        value: `${p.members} of ${totalMembers}`,
        segments: [{ label: "Republicans", v: p.rep, color: REP }, { label: "Democrats", v: p.dem, color: DEM }, { label: "Independents", v: p.ind, color: IND }],
      }))}
    />
  </>
);

// Every PAC that reached at least data.min members, searchable, so readers can look up a company or group.
function PacTable({ all }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: "members", dir: "desc" });
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const dir = sort.dir === "asc" ? 1 : -1;
    return all
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .sort((a, b) => (sort.key === "name" ? a.name.localeCompare(b.name) : a[sort.key] - b[sort.key]) * dir || a.rank - b.rank);
  }, [all, query, sort]);
  const onSort = (key) => setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" }));
  return (
    <>
      <div className="dk-filter-bar"><FilterSearch label="Company or group" value={query} onChange={setQuery} placeholder="Boeing" /></div>
      <div style={{ maxHeight: 640, overflow: "auto" }}>
        <DataTable
          rows={rows.slice(0, 200)}
          rowKey={(p) => p.id}
          sort={sort}
          onSort={onSort}
          columns={[
            { key: "name", header: "Group", sortable: true, render: (p) => <><ExtLink href={`https://www.fec.gov/data/committee/${p.id}/?cycle=2026`}>{p.name}</ExtLink> <KindTag kind={p.kind} /></> },
            { key: "members", header: "Members", align: "right", sortable: true },
            { key: "rep", header: "Rep.", align: "right", sortable: true },
            { key: "dem", header: "Dem.", align: "right", sortable: true },
            { key: "ind", header: "Ind.", align: "right", sortable: true },
            { key: "total", header: "Given to them", align: "right", sortable: true, render: (p) => usd(p.total) },
          ]}
        />
      </div>
      {rows.length > 200 && <p className="dk-hint">First 200 of {fmtInt(rows.length)}. Search to find others.</p>}
    </>
  );
}

function downloadCsv() {
  const head = ["rank", "pac", "type", "fec_id", "members", "republicans", "democrats", "independents", "dollars_to_members"];
  const lines = pacs.map((p) => [p.rank, `"${p.name.replace(/"/g, '""')}"`, p.kind, p.id, p.members, p.rep, p.dem, p.ind, p.total].join(","));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" }));
  a.download = "pac-donations-members-of-congress.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

const DownloadTab = () => (
  <>
    <p className="govuk-body">All {fmtInt(pacs.length)} PACs that gave to at least {data.min} members of the 2025–2026 Congress, as a CSV.</p>
    <button type="button" className="govuk-button govuk-button--secondary" onClick={downloadCsv}>Download CSV</button>
  </>
);

export default function PacReach() {
  return (
    <>
      <h1 className="dk-h1">The top donors to Congress, 2025–2026</h1>
      <p className="govuk-body-l">
        Companies, unions and other groups can&apos;t give their own money to candidates. They donate through a PAC (political action committee), a fund that their staff or members pay into. Here they are ranked by how many members they gave to.
      </p>

      <ChartCard
        id="pac-reach"
        title="Groups whose PAC gave to the most members"
        description={`The top ${SHOWN} of ${fmtInt(pacsGiving)} PACs that gave to the campaign or leadership PAC of a member of the 2025–2026 Congress.`}
        date={period}
        tabs={[
          { label: "Chart", content: <PacBars rows={pacs.slice(0, SHOWN)} what="PAC" showKind /> },
          { label: "Tabular data", short: "Tabular", scroll: true, content: <PacTable all={pacs} /> },
          { label: "Download", content: <DownloadTab /> },
        ]}
      />

      <ChartCard
        id="pac-reach-companies"
        title="Companies whose PAC gave to the most members"
        description={`The top ${COMPANIES} companies. Look up any other company under Tabular data.`}
        date={period}
        tabs={[
          { label: "Chart", content: <PacBars rows={companies.slice(0, COMPANIES)} what="company PAC" /> },
          { label: "Tabular data", short: "Tabular", scroll: true, content: <PacTable all={companies} /> },
        ]}
      />

      <AboutData>
        <li>Most PACs here can give a candidate up to $5,000 per election. The primary and the general election count separately.</li>
        <li>We count a member when a PAC gave to their campaign or leadership PAC, after refunds. The {totalMembers} members are those with a vote on {dayLong(data.asOf)}. Some took office during the period. The FEC doesn&apos;t name the politician behind every leadership PAC, so some counts may be slightly low.</li>
        <li>AIPAC also passes on donations that individuals make through it. Those are far larger than its own gifts and aren&apos;t counted here.</li>
        <li>Personal donations by employees aren&apos;t included, and they give a different ranking. Anthropic&apos;s PAC reached 88 members, but its employees gave more to members than those of any other company we found, about $4.5 million. See <Link to="/insights/ai-donations-huang-hearing">donations from AI company employees</Link>.</li>
        <li>Super PAC spending isn&apos;t included. A donation doesn&apos;t show that a member did anything in return.</li>
        <li>Sources: <ExtLink href={FEC}>FEC bulk files</ExtLink> downloaded on {dayLong(data.asOf)}, <ExtLink href="https://github.com/unitedstates/congress-legislators">congress-legislators</ExtLink>.</li>
      </AboutData>
    </>
  );
}
