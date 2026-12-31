import React from "react";
import "./notes.css";

// The two sections that end an insight page, after its last chart: a title on the left, the text on the right.

// Optional: what a reader needs to understand the finding itself, such as its causes or how firm it is. Two to four
// paragraphs under a title of its own. Most pages do not need one.
export function InsightContext({ title, children }) {
  return (
    <section className="dk-notes">
      <h2 className="dk-notes__title">{title}</h2>
      <div className="dk-notes__context">{children}</div>
    </section>
  );
}

// On every page: how the figures are made, as one bulleted list. Each bullet is one fact a reader needs to read the
// charts correctly, in one or two short sentences, and the last one names the sources.
export function AboutData({ children }) {
  return (
    <section className="dk-notes">
      <h2 className="dk-notes__title">About the data</h2>
      <ul className="dk-notes__list">{children}</ul>
    </section>
  );
}
