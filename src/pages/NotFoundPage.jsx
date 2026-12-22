import React from "react";
import { Link } from "../ui";

export default function NotFoundPage() {
  return (
    <div className="dk-container">
      <main className="govuk-main-wrapper" id="main-content">
        <h1 className="dk-h1">Page not found</h1>
        <p className="govuk-body-l">There is no page at this address. The person or stock may be listed under another name.</p>
        <ul className="govuk-list govuk-list--bullet">
          <li><Link to="/filers">Politicians and officials</Link></li>
          <li><Link to="/tickers">Stocks</Link></li>
          <li><Link to="/trades">Latest trades</Link></li>
          <li><Link to="/insights">Insights</Link></li>
        </ul>
      </main>
    </div>
  );
}
