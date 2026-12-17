import { useEffect, useState } from "react";
import { ChartCard } from "../kit";

function ChartLink({ anchor, label }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const link = event.currentTarget.href;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt("Copy chart link", link);
    }
  }

  const title = "Copy link to " + label;
  return <a className="tab-permalink" href={"#" + anchor} onClick={copy} title={title} aria-label={title}>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d={copied ? "M4 12l5 5L20 6" : "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"} />
    </svg>
    <span className="dk-visually-hidden" role="status">{copied ? "Link copied" : ""}</span>
  </a>;
}

export default function LinkedChartCard({ id, tabs, ...props }) {
  const [active, setActive] = useState(0);
  const anchors = tabs?.map(tab => tab.anchor).join(" ") ?? id;
  useEffect(() => {
    const names = anchors.split(" ");
    let frame;
    function followLink() {
      cancelAnimationFrame(frame);
      const hash = window.location.hash.slice(1);
      if (!hash) setActive(0);
      const index = names.indexOf(hash);
      if (index < 0) return;
      setActive(index);
      // Wait for hydration, route scroll restoration and the new panel height.
      frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    }
    followLink();
    window.addEventListener("hashchange", followLink);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", followLink);
    };
  }, [id, anchors]);

  function select(index) {
    setActive(index);
    const hash = "#" + tabs[index].anchor;
    if (window.location.hash !== hash) window.history.pushState(window.history.state, "", hash);
  }
  const { anchor, label } = tabs?.[active] ?? { anchor: id, label: props.title };
  return <ChartCard {...props} id={id} tabs={tabs} activeTab={active} onTabChange={select}
    right={<ChartLink key={anchor} anchor={anchor} label={label} />} />;
}
