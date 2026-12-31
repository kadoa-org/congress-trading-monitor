import React from "react";
import { INSIGHTS } from "../insights";
import { InsightList } from "../TopicCards";

// The index of insight pages, newest first.
export default function InsightsPage() {
  return (
    <div className="dk-container">
      <main className="govuk-main-wrapper" id="main-content">
        <div className="max-w-3xl">
          <h1 className="dk-h1">Insights</h1>
          <p className="govuk-body-l">Who serves in Congress, what they own and how they trade.</p>
        </div>
        <div className="mt-[40px]"><InsightList insights={INSIGHTS} /></div>
      </main>
    </div>
  );
}
