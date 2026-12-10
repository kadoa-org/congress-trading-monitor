import { useState } from "react";
import data from "../static/ai-donations.json";
import { ChartCard, DataTable } from "../kit";
import { ExtLink, fmtInt, Link } from "../ui";

// Donations from employees and corporate PACs of seven AI companies to the 23 senators who questioned Jensen Huang
// at the Senate Banking hearing on 3 December 2026. A frozen analysis; the data is built in the datasets repo
// (services/custom/datasets/ai-donations).
const STORY = "#D55E00", STORY_TEXT = "#B34700", OTHER = "#8a9196";
// The company chart colours where the money came from, the same for every company, so none is singled out (Okabe-Ito).
const EMP = "#0072B2", PAC = "#E69F00";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const dayLong = (s) => `${+s.slice(8, 10)} ${MONTHS[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
const usd = (v) => `$${fmtInt(Math.round(v))}`;
const short = (v) => (v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `$${Math.round(v / 1e3)}K` : `$${Math.round(v)}`);
const sum = (o = {}) => Object.values(o).reduce((a, b) => a + b, 0);
const FOCUS = "Anthropic";
const HEARING = "https://www.kadoa.com/companies/insights/jensen-huang-congress-testimony";
const FEC = "https://www.fec.gov/data/receipts/";
// Senators who file trades link to their member page; the others to their FEC candidate page.
const SenatorName = ({ s }) => (s.filer ? <Link to={`/filer/${encodeURIComponent(s.filer)}`}>{s.name}</Link> : <ExtLink href={`https://www.fec.gov/data/candidate/${s.candidate_id}/`}>{s.name}</ExtLink>);

// A horizontal bar of up to two segments with the label above it, so names never compete with bars for width.
function Bars({ rows, scale, label }) {
  return (
    <div role="img" aria-label={label}>
      {rows.map((r) => (
        <div key={r.key} style={{ margin: "0 0 12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 16, lineHeight: 1.3 }}>
            <span style={{ fontWeight: r.focus ? 700 : 400, color: r.focus ? STORY_TEXT : undefined }}>
              {r.senator ? <SenatorName s={r.senator} /> : r.name} {r.note && <span className="dk-hint">{r.note}</span>}
            </span>
            <span style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{r.value}</span>
          </div>
          <div style={{ display: "flex", height: 14, marginTop: 4, background: "rgba(0,0,0,0.04)" }}>
            {r.segments.map((s, i) => s.v > 0 && (
              <div key={i} title={`${s.label}: ${usd(s.v)}`} style={{ width: `${(s.v / scale) * 100}%`, background: s.color, opacity: s.light ? 0.45 : 1 }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const Key = ({ items }) => (
  <div className="dk-hint" style={{ display: "flex", gap: "6px 20px", flexWrap: "wrap", margin: "0 0 14px", fontSize: 16 }}>
    {items.map(([label, color, light]) => (
      <span key={label} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
        <span style={{ width: 14, height: 14, background: color, opacity: light ? 0.45 : 1, display: "inline-block" }} />
        {label}
      </span>
    ))}
  </div>
);

function downloadCsv() {
  const head = ["senator", "party", "state", ...data.companies.flatMap((c) => [`${c}_employees`, `${c}_pac`])];
  const lines = data.senators.map((s) => [s.name, s.party, s.state, ...data.companies.flatMap((c) => [s.employees[c] ?? 0, s.pac[c] ?? 0])].join(","));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" }));
  a.download = "ai-company-donations-banking-senators.csv";
  a.click();
}

export default function AiDonations() {
  const { companies, senators } = data;
  const byCompany = companies.map((c) => ({
    c: c === "NVIDIA" ? "Nvidia" : c,
    key: c,
    emp: senators.reduce((a, s) => a + (s.employees[c] ?? 0), 0),
    pac: senators.reduce((a, s) => a + (s.pac[c] ?? 0), 0),
    reached: senators.filter((s) => (s.employees[c] ?? 0) > 0).length,
  })).sort((a, b) => b.emp + b.pac - (a.emp + a.pac));
  const focus = byCompany.find((r) => r.c === FOCUS);
  const others = byCompany.filter((r) => r.c !== FOCUS);
  const othersEmp = others.reduce((a, r) => a + r.emp, 0);
  const companyScale = Math.max(...byCompany.map((r) => r.emp + r.pac));

  const perSenator = senators.map((s) => {
    const a = Math.max(0, (s.employees[FOCUS] ?? 0) + (s.pac[FOCUS] ?? 0));
    const o = Math.max(0, sum(s.employees) + sum(s.pac) - a);
    return { ...s, a, o };
  }).sort((x, y) => y.a + y.o - (x.a + x.o) || x.name.localeCompare(y.name));
  const senatorScale = Math.max(...perSenator.map((s) => s.a + s.o));
  const noFocus = perSenator.filter((s) => s.a === 0).map((s) => s.name);

  const [sort, setSort] = useState({ key: "total", dir: "desc" });
  const tableRows = [...perSenator].sort((x, y) => {
    const v = (r) => (sort.key === "name" ? r.name : sort.key === "a" ? r.a : r.a + r.o);
    const d = sort.key === "name" ? v(x).localeCompare(v(y)) : v(x) - v(y);
    return sort.dir === "asc" ? d : -d;
  });
  const onSort = (key) => setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" }));
  const period = `${dayLong(data.from)} to ${dayLong(data.to)}`;

  return (
    <>
      <h1 className="dk-h1">AI company donations to the senators who questioned Jensen Huang</h1>
      <p className="govuk-body-l">
        Employees of {FOCUS} gave {usd(focus.emp)} to {focus.reached} of the 23 senators who questioned Nvidia&apos;s chief executive at the{" "}
        <ExtLink href={HEARING}>Senate Banking hearing</ExtLink> on 3 December. That is more than employees of the other six AI companies gave them combined: {usd(othersEmp)}.
      </p>
      <p className="govuk-body-l">
        The money came from {data.distinctDonors[FOCUS]} people who list {FOCUS} as their employer, not from the company. {FOCUS}&apos;s PAC gave {usd(focus.pac)}; the PACs of Microsoft and Google gave more.
      </p>

      <ChartCard
        id="ai-donations-company"
        title="Donations to the 23 senators, by company"
        description="From employees and from the company's PAC, to the senators' campaigns and leadership PACs."
        date={period}
        tabs={[
          {
            label: "Chart",
            content: (
              <>
                <Key items={[["From employees", EMP, false], ["From the company's political action committee (PAC)", PAC, false]]} />
                <Bars
                  scale={companyScale}
                  label={`Donations to the 23 senators by company. ${byCompany.map((r) => `${r.c} ${usd(r.emp + r.pac)}`).join(", ")}.`}
                  rows={byCompany.map((r) => ({
                    key: r.c,
                    name: r.c,
                    value: short(r.emp + r.pac),
                    segments: [
                      { label: "From employees", v: r.emp, color: EMP },
                      { label: "From the company PAC", v: r.pac, color: PAC },
                    ],
                  }))}
                />
              </>
            ),
          },
          {
            label: "Tabular data",
            short: "Tabular",
            scroll: true,
            content: (
              <DataTable
                rows={byCompany}
                rowKey={(r) => r.c}
                columns={[
                  { key: "c", header: "Company" },
                  { key: "emp", header: "Employees", align: "right", render: (r) => usd(r.emp) },
                  { key: "pac", header: "PAC", align: "right", render: (r) => usd(r.pac) },
                  { key: "reached", header: "Senators", align: "right", render: (r) => r.reached },
                ]}
              />
            ),
          },
        ]}
        footer={<p>Source: <ExtLink href={FEC}>FEC</ExtLink> itemized receipts.</p>}
      />

      <ChartCard
        id="ai-donations-senator"
        title="Donations from the seven AI companies, by senator"
        description={`Employees and PACs combined. ${noFocus.length} senators got nothing from ${FOCUS} employees or its PAC.`}
        date={period}
        tabs={[
          {
            label: "Chart",
            content: (
              <>
                <Key items={[[FOCUS, STORY, false], ["Google, Microsoft, Meta, OpenAI, Nvidia, xAI", OTHER, false]]} />
                <Bars
                  scale={senatorScale}
                  label={`AI company donations by senator, largest first: ${perSenator.slice(0, 5).map((s) => `${s.name} ${usd(s.a + s.o)}`).join(", ")}.`}
                  rows={perSenator.map((s) => ({
                    key: s.name,
                    name: s.name,
                    note: `${s.party}-${s.state}`,
                    senator: s,
                    value: short(s.a + s.o),
                    segments: [
                      { label: FOCUS, v: s.a, color: STORY },
                      { label: "Other six companies", v: s.o, color: OTHER },
                    ],
                  }))}
                />
              </>
            ),
          },
          {
            label: "Tabular data",
            short: "Tabular",
            scroll: true,
            content: (
              <DataTable
                rows={tableRows}
                rowKey={(r) => r.name}
                sort={sort}
                onSort={onSort}
                columns={[
                  { key: "name", header: "Senator", sortable: true, render: (r) => <><SenatorName s={r} /> <span className="dk-hint">{r.party}-{r.state}</span></> },
                  { key: "a", header: FOCUS, align: "right", sortable: true, render: (r) => usd(r.a) },
                  { key: "total", header: "All seven", align: "right", sortable: true, render: (r) => usd(r.a + r.o) },
                ]}
              />
            ),
          },
          {
            label: "Download",
            content: (
              <>
                <p className="govuk-body">All 23 senators as a CSV: employee and PAC donations for each of the seven companies.</p>
                <button type="button" className="govuk-button govuk-button--secondary" onClick={downloadCsv}>Download CSV</button>
              </>
            ),
          },
        ]}
        footer={<p>Source: <ExtLink href={FEC}>FEC</ExtLink> itemized receipts.</p>}
      />

      <section className="insight-about">
        <h2>About the data</h2>
        <ul>
          <li>Senators: the 23 Banking Committee members who spoke at the hearing. Money counts when it reached a senator&apos;s campaign committee or leadership PAC from {dayLong(data.from)}, including donations made through ActBlue, WinRed and joint fundraising committees.</li>
          <li>Employee donations are those where the donor named one of the companies as employer: Anthropic, OpenAI, Nvidia, Google (with Alphabet, DeepMind and YouTube), Meta (with Facebook), Microsoft or xAI. Refunds are subtracted. Donations of $200 or less a year don&apos;t have to be itemized, so they are mostly missing.</li>
          <li>The data runs to {dayLong(data.to)}, the end of the latest reports the FEC has processed.</li>
          <li>Reports elsewhere put Anthropic-linked money to these senators at $1.2 million. That count adds the full amount given to joint fundraising committees, which is shared with party committees, and donations from Anthropic&apos;s lobbyists. Lobbyists aren&apos;t included here.</li>
        </ul>
      </section>
    </>
  );
}
