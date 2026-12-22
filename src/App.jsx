import React, { useEffect, useRef, useState } from "react";
import TradingSkeleton from "./components/TradingSkeleton";
import CommandPalette from "./components/CommandPalette";
import { SiteFooter } from "./kit";
import Masthead from "./Masthead";
import AboutPage from "./pages/AboutPage";
import InsightsPage from "./pages/InsightsPage";
import InsightPage from "./pages/InsightPage";
import LobbyingPage from "./pages/LobbyingPage";
import { insightBySlug } from "./insights";
import FilerPage from "./pages/FilerPage";
import FilersPage from "./pages/FilersPage";
import NotFoundPage from "./pages/NotFoundPage";
import OverviewPage from "./pages/OverviewPage";
import TickerPage from "./pages/TickerPage";
import TickersPage from "./pages/TickersPage";
import TradesPage from "./pages/TradesPage";
import { useRoute } from "./router";
import { fetchData } from "./data";
import { filerTitle, isIndexedTicker, tickerTitle, TITLES } from "./seo";

async function loadAll(seed = {}) {
  const [stats, trades, filers, tickers, returns, prices, flows, oversight, lobbyingMcap] = await Promise.all(
    ["stats", "trades", "filers", "tickers", "returns", "prices", "flows", "oversight", "lobbying-mcap"]
      .map((name) => seed[name] ?? fetchData(`${import.meta.env.BASE_URL}data/${name}.json`)),
  );

  return prepareData({ stats, trades, filers, tickers, returns, prices, flows, oversight, "lobbying-mcap": lobbyingMcap });
}

function prepareData({ stats = null, trades = [], filers = [], tickers = [], returns = [], prices = {}, flows = [], oversight = null, "lobbying-mcap": lobbyingMcap = null } = {}) {
  // An official "of the Trump II cabinet" is anyone in the executive branch with a trade since January 20, 2025.
  const decoratedFilers = filers.map((f) => {
    const admins = Object.keys(f.byAdmin ?? {});
    return { ...f, admins, cabinet: f.branch === "executive" && admins.includes("trump2") };
  });
  const filersById = new Map(decoratedFilers.map((f) => [f.id, f]));

  // Decorate returns with photo_url + office + cabinet + admins so leaderboards
  // can render avatars + admin context without each consumer doing its own join.
  const returnsEnriched = returns.map((r) => {
    const f = filersById.get(r.id);
    return f ? { ...r, photo_url: f.photo_url, office: f.office, admins: f.admins, cabinet: f.cabinet } : r;
  });
  return {
    stats,
    trades,
    filers: decoratedFilers,
    tickers,
    returns: returnsEnriched,
    prices,
    flows,
    oversight,
    lobbyingMcap,
    filersById,
  };
}

// The prerendered page carries the same title (scripts/prerender.mjs); this keeps the tab right after client navigation.
function routeTitle(route, data) {
  switch (route.name) {
    case "ticker":
      return tickerTitle(route.symbol);
    case "filer": {
      const f = data.filersById.get(route.id);
      return f ? filerTitle(f) : "Page not found";
    }
    case "insight":
      return insightBySlug(route.slug)?.seoTitle ?? "Page not found";
    default:
      return TITLES[route.name] ?? "Page not found";
  }
}

export default function App({ initialPage = null }) {
  const [asOf] = useState(() => initialPage?.asOf ?? Date.now());
  const route = useRoute(initialPage?.route);
  const [data, setData] = useState(() => prepareData(initialPage?.datasets ?? { filers: initialPage?.filers ?? [], returns: initialPage?.returns ?? [] }));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cmdkOpen, setCmdkOpen] = useState(false);

  useEffect(() => {
    let active = true;
    loadAll(initialPage?.datasets).then((d) => {
      if (!active) return;
      setData(d);
      setLoading(false);
    }).catch((cause) => {
      if (!active) return;
      console.error("Failed to load trading data", cause);
      setError(cause);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.name, route.id, route.symbol]);

  // Title, canonical and robots follow client-side navigation. Addresses that never existed are answered with a real
  // 404 by the host; here they only occur through an old in-page link.
  const notFound = route.name === "notFound" || (!loading && !error && (
    (route.name === "ticker" && !data.tickers.some((t) => t.ticker === route.symbol))
    || (route.name === "filer" && !data.filersById.has(route.id))
    || (route.name === "insight" && !insightBySlug(route.slug))));
  const prerendered = useRef(Boolean(initialPage));
  useEffect(() => {
    if (loading || error) return;
    if (prerendered.current) { prerendered.current = false; return; } // the page already carries its own head
    const link = document.head.querySelector('link[rel="canonical"]') ?? document.head.appendChild(Object.assign(document.createElement("link"), { rel: "canonical" }));
    link.href = `https://www.kadoa.com${window.location.pathname}`;
    document.title = notFound ? "Page not found" : routeTitle(route, data);
    const stock = route.name === "ticker" ? data.tickers.find((t) => t.ticker === route.symbol) : null;
    document.head.querySelector('meta[name="robots"]')?.remove();
    if (notFound || (stock && !isIndexedTicker(stock)))
      document.head.appendChild(Object.assign(document.createElement("meta"), { name: "robots", content: "noindex, follow" }));
  }, [route.name, route.symbol, route.id, route.slug, loading, error, notFound, data.tickers, data.filersById]);

  // Global Cmd+K / Ctrl+K
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdkOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const hasInitialRoute = initialPage?.datasets && initialPage.route.name === route.name;

  if ((loading || error) && !hasInitialRoute && route.name !== "ticker" && route.name !== "filer") {
    return (
      <div className="min-h-screen bg-white text-ink">
        <Masthead asOf={asOf} route={route} stats={null} onOpenCmdK={() => setCmdkOpen(true)} />
        {error ? <div role="alert" className="dk-container py-8">
          <p>Failed to load interactive trading data. Please try reloading the page.</p>
          <button type="button" className="govuk-button" onClick={() => window.location.reload()}>Reload page</button>
        </div> : <TradingSkeleton />}
      </div>
    );
  }

  return (
    // overflow-x-clip: keep any accidental wide element (data tables have their
    // own overflow-x-auto scrollers) from pushing the page wider than the phone
    // viewport, which was eating the container's left gutter on mobile.
    // `clip` (not `hidden`) avoids creating a scroll container that would break
    // sticky positioning.
    <div className="min-h-screen bg-white text-ink overflow-x-clip">
      <Masthead asOf={asOf} route={route} stats={data.stats} onOpenCmdK={() => setCmdkOpen(true)} />
      {route.name === "overview" && <OverviewPage data={data} asOf={asOf} />}
      {error && <div role="alert" className="dk-container py-4">
        <p>Search and dashboard data could not load.</p>
        <button type="button" className="govuk-button" onClick={() => window.location.reload()}>Reload page</button>
      </div>}
      {notFound && <NotFoundPage />}
      {route.name === "filers" && <FilersPage data={data} />}
      {route.name === "tickers" && <TickersPage data={data} />}
      {route.name === "trades" && <TradesPage data={data} />}
      {route.name === "insights" && <InsightsPage data={data} />}
      {route.name === "insight" && !notFound && <InsightPage slug={route.slug} data={data} />}
      {route.name === "lobbying" && <LobbyingPage data={data} />}
      {route.name === "about" && <AboutPage data={data} />}
      {route.name === "filer" && !notFound && (
        <FilerPage
          key={route.id}
          filerId={route.id}
          initialData={initialPage?.route.id === route.id ? initialPage.filerData : null}
          asOf={initialPage?.asOf}
          filersIndex={data.filers}
          filersById={data.filersById}
          prices={data.prices}
          returns={data.returns}
        />
      )}
      {route.name === "ticker" && !notFound && <TickerPage key={route.symbol} symbol={route.symbol} filersById={data.filersById} initialData={initialPage?.route.symbol === route.symbol ? initialPage.tickerData : null} />}

      <CommandPalette open={cmdkOpen} onClose={() => setCmdkOpen(false)} filers={data.filers} tickers={data.tickers} />
      <SiteFooter current="congress" />
    </div>
  );
}
