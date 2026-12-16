"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BootstrapPageShell } from "./bootstrap-page-shell";
import { Breadcrumbs } from "./breadcrumbs";
import { MarketMoverDataTable } from "./market-mover-data-table";
import { MarketMoverContent } from "./market-mover-content";
import { MarketMoverFilters } from "./market-mover-filters";
import { getMarketMoverContent } from "../lib/market-mover-content";
import { ScreenerSidebar } from "./common/common-sidebar";
import InfoPopover from "./InfoPopover";

function getFilteredTitle(slug, exchange, period) {
  const market = exchange.toUpperCase();
  const periods = { today: "Today", week: "Week", month: "Month" };
  if (slug === "top-gainers") return `${market} Top Gainers ${periods[period]}`;
  if (slug === "top-losers") return `${market} Top Losers ${periods[period]}`;
  if (slug === "52-week-high-stocks") return `${market} 52 Week High Stocks`;
  if (slug === "52-week-low-stocks") return `${market} 52 Week Low Stocks`;
  if (slug === "penny-stocks-list-in-india")
    return `${market} Penny Stocks List in India`;
  const priceMatch = slug.match(/^stocks-under-(\d+)-rs$/);
  if (priceMatch) return `${market} Stocks Below ₹${priceMatch[1]}`;
  return `Most Active Stocks ${market}`;
}

function getUpdatedAt(data) {
  const rows = Array.isArray(data) ? data : [];
  const row = rows.find(
    (item) =>
      item?.updatedAt || item?.upd_time || item?.Upd_Time || item?.updateTime,
  );
  const value =
    row?.updatedAt || row?.Upd_Time || row?.upd_time || row?.updateTime;
  if (!value) return "Market data unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Market data unavailable";

  const timeZone = "Asia/Kolkata";
  const timeParts = new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).formatToParts(date);
  const hour = timeParts.find((part) => part.type === "hour")?.value;
  const minute = timeParts.find((part) => part.type === "minute")?.value;

  if (hour === "00" && minute === "00") {
    const formattedDate = new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeZone,
    }).format(date);
    return `${formattedDate}, 3:30 PM`;
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(date);
}

function getAnalyseUrl(slug) {
  if (slug === "most-active-stocks")
    return "https://dhan.co/stock-market-live/most-active-by-value/";
  if (slug === "top-losers")
    return "https://dhan.co/stock-market-live/top-losers-today/";
  return "https://dhan.co/stock-market-live/top-gainers-today/";
}

export function MarketMoversClientPage({
  slug,
  config,
  initialData,
  initialExchange,
  initialPeriod,
  initialPage = 1,
  initialPerPage = 25,
}) {
  const [data, setData] = useState(
    Array.isArray(initialData) ? initialData : [],
  );
  const [selection, setSelection] = useState({
    exchange: initialExchange,
    period: initialPeriod,
  });
  const title = getFilteredTitle(slug, selection.exchange, selection.period);
  const content = getMarketMoverContent(slug);
  const hasCompactMobileLayout = true;
  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Screener", href: "/screener" },
    { label: config.heading, href: `/screener/${slug}` },
  ];
  // Leave the server's SEO <title> alone until the user picks another
  // exchange or period; from then on the title follows the filters.
  const titleChangedRef = useRef(false);
  useEffect(() => {
    const isDefaultView =
      selection.exchange === initialExchange &&
      selection.period === initialPeriod;
    if (isDefaultView && !titleChangedRef.current) return;
    titleChangedRef.current = true;
    document.title = `${title} | EquityPandit`;
  }, [
    title,
    selection.exchange,
    selection.period,
    initialExchange,
    initialPeriod,
  ]);

  function handleDataChange(result) {
    setData(Array.isArray(result?.data) ? result.data : []);
    setSelection({
      exchange: result?.exchange || initialExchange,
      period: result?.period || initialPeriod,
    });
  }
  return (
    <main className="market-movers-page">
      <BootstrapPageShell header={null}>
        {/*
        <section
          className="text-white"
          style={{ backgroundColor: "#0B1D33" }}
        >
          <div className="container-fluid px-2 px-xl-4 py-3">
            <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-1 gap-md-2">
              <div className="market-movers-heading" style={{ minWidth: 0 }}>
                <Breadcrumbs breadcrumbs={breadcrumbs} light className="mb-0" />
                <div className="d-flex align-items-center gap-2 mt-2">
                  <h1 className="fs-6 fs-md-5 fw-bold lh-sm mb-0 text-white">
                    {title}
                  </h1>
                  <InfoPopover
                    description={config.description}
                    className="text-white"
                  />
                </div>
              </div>
              <div className="text-md-end flex-shrink-0">
                <p className="small text-white-50 text-nowrap mb-0">
                  <small>Last updated at </small>{" "}
                  <br className="d-none d-md-inline" />
                  <small>{getUpdatedAt(data)}</small>
                </p>
              </div>
            </div>
          </div>
        </section>
        */}
        <div className="row g-4 align-items-start seo-layout market-movers-page">
          <div className="col-xl-9">
            <Breadcrumbs breadcrumbs={breadcrumbs} />
            <div className="d-flex align-items-center gap-2">
              <h1 className="fs-3 fw-bold lh-sm text-body-emphasis mb-0">
                {title}
              </h1>
              <InfoPopover description={config.description} />
            </div>
            <p className="small text-secondary mb-3 d-inline-flex align-items-center gap-2">
              <small>
                Last Updated: <span>{getUpdatedAt(data)}</span>
              </small>
            </p>
            <MarketMoverDataTable
              slug={slug}
              description={config.description}
              data={data}
              exchange={selection.exchange}
              period={selection.period}
              currentPage={initialPage}
              perPage={initialPerPage}
              filters={
                <MarketMoverFilters
                  slug={slug}
                  initialExchange={initialExchange}
                  initialPeriod={initialPeriod}
                  showPeriod={config.filters === "exchange-period"}
                  onSelectionChange={setSelection}
                  onDataChange={handleDataChange}
                />
              }
            />
            <MarketMoverContent content={content} />
          </div>

          <div className="col-12 col-xl-3 sticky-top" style={{ top: "1rem" }}>
            <ScreenerSidebar />
          </div>
        </div>
      </BootstrapPageShell>
    </main>
  );
}
