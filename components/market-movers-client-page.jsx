"use client";

import { Suspense, use, useEffect, useRef, useState } from "react";
import { BootstrapPageShell } from "./bootstrap-page-shell";
import { Breadcrumbs } from "./breadcrumbs";
import { LoadingMovers, MarketMoverDataTable } from "./market-mover-data-table";
import { normalizeMarketMoverRow } from "../lib/market-movers";
import { MarketMoverContent } from "./market-mover-content";
import { MarketMoverFilters } from "./market-mover-filters";
import { ScreenerSidebar } from "./common/common-sidebar";
import { StickySidebar } from "./common/sticky-sidebar";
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

export function MarketMoversClientPage(props) {
  const { slug, config, content, initialExchange, initialPeriod } = props;
  const [selection, setSelection] = useState({
    exchange: initialExchange,
    period: initialPeriod,
  });
  const title = getFilteredTitle(slug, selection.exchange, selection.period);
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
    props.initialPage,
    props.initialPerPage,
  ]);

  return (
    <main className="market-movers-page">
      <BootstrapPageShell>
        <div className="row g-4 align-items-start seo-layout market-movers-page">
          <div className="col-xl-9">
            <Breadcrumbs breadcrumbs={breadcrumbs} prefetch={false} />
            <div className="d-flex align-items-center gap-2">
              <h1 className="fs-3 fw-bold lh-sm text-body-emphasis mb-0">
                {title}
              </h1>
              <InfoPopover description={config.description} />
            </div>
            <Suspense fallback={<LoadingMovers />}>
              <MarketMoverResults
                {...props}
                selection={selection}
                setSelection={setSelection}
              />
            </Suspense>
            <MarketMoverContent content={content} />
          </div>

          <StickySidebar as="aside" className="col-12 col-xl-3">
            <ScreenerSidebar />
          </StickySidebar>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

function MarketMoverResults({
  slug,
  config,
  initialData,
  initialExchange,
  initialPeriod,
  initialPage = 1,
  initialPerPage = 25,
  selection,
  setSelection,
}) {
  const initialRows = use(initialData);
  const [filteredRows, setFilteredRows] = useState(null);
  const data = filteredRows ?? initialRows;

  function handleDataChange(result) {
    setFilteredRows(result.data.map((row) => normalizeMarketMoverRow(row, slug)));
    setSelection({
      exchange: result?.exchange || initialExchange,
      period: result?.period || initialPeriod,
    });
  }

  return (
    <>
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
    </>
  );
}
