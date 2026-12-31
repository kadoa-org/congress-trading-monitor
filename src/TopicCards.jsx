import React from "react";
import { Link, longDate } from "./ui";

/** A front page section. The heading links to the page with everything on the subject; `desc` defines a measure. */
export function TopicSection({ title, to, desc, children }) {
  return (
    <section className="topic-section">
      <h2>{to ? <Link to={to}>{title}</Link> : title}</h2>
      {desc && <p className="topic-section__desc">{desc}</p>}
      {children}
    </section>
  );
}

export const TopicCards = ({ columns = 3, children }) => <ul className="topic-cards" style={{ "--card-columns": columns }}>{children}</ul>;

/** One subject: a title, a line saying what the figure is, the figure, and a note next to it. */
export function TopicCard({ title, to, desc, figure, note, children }) {
  return (
    <li className="topic-card">
      <h3 className="topic-card__title">{to ? <Link to={to}>{title}</Link> : title}</h3>
      {desc && <p className="topic-card__desc">{desc}</p>}
      {figure && <p className="topic-card__figure">{figure} {note && <span className="topic-card__note">{note}</span>}</p>}
      {children}
    </li>
  );
}

/** The page's main figures in one row under the introduction. Every label says what its figure is, so the row needs no
 *  heading. */
export function SummaryFigures({ items }) {
  return (
    <div className="summary">
      <dl className="summary__row">
        {items.filter(Boolean).map((item) => (
          <div key={item.label} className="summary__item">
            <dt>{item.label}</dt>
            <dd className="summary__value">{item.to ? <Link to={item.to}>{item.value}</Link> : item.value}</dd>
            <dd className="summary__detail">{item.detail}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Insights as a news list, newest first: the title, a summary and the date, with a rule between items. */
export function InsightList({ insights, as: Title = "h2" }) {
  return (
    <ul className="insight-list">
      {insights.map((i) => (
        <li key={i.slug}>
          <Title className="insight-list__title"><Link to={`/insights/${i.slug}`}>{i.title}</Link></Title>
          <p className="insight-list__summary">{i.summary}</p>
          <p className="insight-list__date"><time dateTime={i.published}>{longDate(i.published)}</time></p>
        </li>
      ))}
    </ul>
  );
}
