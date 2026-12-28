"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CommonTable } from "../../../components/CommonTable";
import { HomeAdBanner } from "../../../components/home-ad-banner";
import {
  LoginRequiredSection,
  lockedTableColumns,
} from "../../../components/auth/LoginRequiredSection";
import { RangeCell } from "../../../components/market-mover-data-table";
import { useMarketRefreshCount } from "../../../components/market-overview";
import { WatchlistButton } from "../../../components/watchlist-button";
import { WorldIndicesTable } from "./WorldIndicesTable";
import { StickySidebar } from "../../../components/common/sticky-sidebar";

const sections = [
  {
    key: "gainers",
    title: "Top Gainers",
    caption: "Top gainers today",
    href: "/screener/top-gainers",
  },
  {
    key: "losers",
    title: "Top Losers",
    caption: "Top losers today",
    href: "/screener/top-losers",
  },
  {
    key: "week-high",
    title: "52W High",
    caption: "52 week high stocks",
    href: "/screener/52-week-high-stocks",
  },
  {
    key: "week-low",
    title: "52W Low",
    caption: "52 week low stocks",
    href: "/screener/52-week-low-stocks",
  },
  {
    key: "most-active",
    title: "Most Active",
    caption: "Most active stocks",
    href: "/screener/most-active-stocks",
  },
  {
    key: "fundamental",
    title: "Top Fundamental Rating Stocks",
    caption: "Top fundamental rating stocks",
    href: "/screener/top-fundamental-rating",
  },
  {
    key: "technical",
    title: "Top Technical Rating Stocks",
    caption: "Top technical rating stocks",
    href: "/screener/top-technical-rating",
  },
  // Gap tabs load from /api/market-scans when first opened
  {
    key: "gap-up",
    title: "Gap Up",
    caption: "Gap up stocks",
    href: "/screener/gap-up-stocks",
    anchor: "scan-gap",
    params: { scan: "gap", gapType: "gapUp", gapStatus: "unfilled" },
  },
  {
    key: "gap-down",
    title: "Gap Down",
    caption: "Gap down stocks",
    href: "/screener/gap-down-stocks",
    params: { scan: "gap", gapType: "gapDown", gapStatus: "unfilled" },
  },
];

const numberFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatNumber(value) {
  if (value === null || value === undefined || value === "") return "—";

  const number = Number(value);
  return Number.isFinite(number) ? numberFormatter.format(number) : "—";
}

function stockSlug(symbol) {
  return String(symbol ?? "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeMarketRow(row, tabKey) {
  const price = Number(row.price);
  const change = Number(row.priceChange ?? row.change);
  const derivedPreviousClose =
    Number.isFinite(price) && Number.isFinite(change) ? price - change : null;

  return {
    ...row,
    key:
      row.key ??
      row.coCode ??
      row.co_code ??
      row.sc_code ??
      row.Sc_Code ??
      row.symbol ??
      row.Symbol,
    symbol: row.symbol ?? row.Symbol ?? row.SYMBOL ?? "",
    name:
      row.name ?? row.lname ?? row.co_name ?? row.coName ?? row.Co_Name ?? "",
    change: row.priceChange ?? row.change,
    percent: row.percent ?? row.change,
    previousClose: row.previousClose ?? derivedPreviousClose,
    weekHigh: row.weekHigh ?? (tabKey === "week-high" ? row.level : null),
    weekLow: row.weekLow ?? (tabKey === "week-low" ? row.level : null),
  };
}

function ChangeValue({ value, percent = false }) {
  const number = Number(value);
  const formattedValue = formatNumber(value);

  return (
    <span
      className={
        number < 0
          ? "text-danger"
          : number > 0
            ? "text-success"
            : "text-secondary"
      }
    >
      {formattedValue === "—" || !percent
        ? formattedValue
        : `${formattedValue}%`}
    </span>
  );
}

// Values the mobile column can show; tapping its header moves to the next one
const mobileMetrics = [
  {
    label: "CMP",
    render: (stock) => {
      const change = Number(stock.change);
      const changeColor =
        change < 0 ? "danger" : change > 0 ? "success" : "secondary";

      return (
        <span className="d-flex w-100 flex-column align-items-end">
          <span>{formatNumber(stock.price)}</span>
          <span className={`small text-${changeColor}`}>
            {formatNumber(stock.change)} ({formatNumber(stock.percent)}%)
          </span>
        </span>
      );
    },
  },
  {
    label: "Day range",
    render: (stock) => (
      <RangeCell low={stock.low} high={stock.high} current={stock.price} />
    ),
  },
  {
    label: "52W range",
    render: (stock) => (
      <RangeCell
        low={stock.weekLow}
        high={stock.weekHigh}
        current={stock.price}
        markerClass="bg-info"
      />
    ),
  },
];

// Mobile shows one value column, like the screener page, with the hidden
// bookmark retained.
function mobileMetricColumn(watchlistColumn, metricIndex, onNextMetric) {
  const metric = mobileMetrics[metricIndex % mobileMetrics.length];

  return {
    key: "mobilePrice",
    title: (
      <button
        className="d-block w-100 bg-transparent border-0 p-0 text-end text-body-emphasis fw-bold"
        type="button"
        aria-label={`Showing ${metric.label}. Click to show the next column.`}
        onClick={onNextMetric}
      >
        <span className="me-1" aria-hidden="true">
          ‹›
        </span>
        {metric.label}
      </button>
    ),
    render: (stock) => {
      return (
        <span className="d-flex align-items-center justify-content-end gap-2">
          {metric.render(stock)}
          {watchlistColumn ? (
            <span className="d-none">{watchlistColumn.render(stock)}</span>
          ) : null}
        </span>
      );
    },
  };
}

function TabbedStockTable({
  title,
  tabs,
  columns,
  rowsBySection,
  locked = false,
  tabVariant = "buttons",
  loading,
  id,
}) {
  const [activeTab, setActiveTab] = useState(tabs[0].key);
  const [metricIndex, setMetricIndex] = useState(0);
  const activeSection = tabs.find((tab) => tab.key === activeTab) ?? tabs[0];
  const selectTab = (tab) => setActiveTab(tab.key);
  const isDefault = activeSection.key === tabs[0].key;
  const tabRows = useMarketTab(isDefault ? null : activeSection.key);
  const pending = isDefault ? loading : tabRows === undefined;

  // A tab with a matching `anchor` opens when the page loads at #anchor
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    const tab = tabs.find((item) => item.anchor && item.anchor === hash);
    if (tab) selectTab(tab);
  }, []);
  // `title` may be a function of the active tab, e.g. to link to its screener
  const heading = typeof title === "function" ? title(activeSection) : title;
  // One table for all sizes, spaced like the screener page.
  const tableColumns = [
    columns[0],
    {
      ...mobileMetricColumn(
        columns.find((column) => column.key === "watchlist"),
        metricIndex,
        () => setMetricIndex((index) => index + 1),
      ),
      headerClassName: "d-md-none text-end text-nowrap py-2 px-3",
      cellClassName: "d-md-none py-2 px-3 text-end text-nowrap",
    },
    ...columns.slice(1).map((column) => ({
      ...column,
      headerClassName:
        column.key === "watchlist"
          ? "d-none"
          : `d-none d-md-table-cell ${column.headerClassName || ""}`,
      cellClassName:
        column.key === "watchlist"
          ? "d-none"
          : `d-none d-md-table-cell ${column.cellClassName || ""}`,
    })),
  ];
  const rows = ((isDefault ? rowsBySection[activeSection.key] : tabRows) ?? []).map((row, index) => {
    const stock = normalizeMarketRow(row, activeSection.key);

    return {
      ...stock,
      id: stock.key || stock.symbol || index,
    };
  });

  return (
    <article id={id} style={id ? { scrollMarginTop: 110 } : undefined}>
      <h3 className="h5 fw-bold mb-2 pb-1 text-body-emphasis">{heading}</h3>
      {tabVariant === "underline" ? (
        <nav
          className="nav d-flex flex-nowrap gap-3 gap-md-4 border-bottom w-100 overflow-x-auto"
          role="tablist"
          aria-label="Market movers tabs"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {tabs.map((tab) => {
            const isActive = tab.key === activeSection.key;

            return (
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                key={tab.key}
                onClick={() => selectTab(tab)}
                className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 border-top-0 border-start-0 border-end-0 px-0 py-2 fs-6 bg-transparent ${
                  isActive
                    ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
                    : "text-body-secondary fw-normal"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      ) : (
        <div
          className="btn-group btn-group-sm mb-2"
          role="group"
          aria-label="Table tabs"
        >
          {tabs.map((tab) => {
            const isActive = tab.key === activeSection.key;

            return (
              <button
                aria-pressed={isActive}
                className={`btn ${isActive ? "btn-dark text-white" : "btn-outline-dark"}`}
                key={tab.key}
                onClick={() => selectTab(tab)}
                type="button"
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* {locked && rows.length > 0 ? (
        <LoginRequiredSection
          centerLock
          label="Sign in to view Top Rating Stocks"
          message="Sign in to view the stock's insight."
          preview={renderTable(lockedTableColumns(tableColumns))}
        >
          {renderTable(tableColumns)}
        </LoginRequiredSection>
      ) : ( */}
        {renderTable(tableColumns)}
      {/* )} */}
    </article>
  );

  function renderTable(visibleColumns) {
    return (
      <CommonTable
        columns={visibleColumns}
        data={rows}
        caption={activeSection.caption}
        emptyTitle="Loading market data…"
        emptyMessage="Please try again shortly."
        tableClassName="small screener-stock-table mb-0"
        containerClassName="border-0"
        containerStyle={{
          "--bs-border-radius-lg": "0.5rem",
          minHeight: pending ? "23rem" : undefined,
        }}
        scrollable={false}
      />
    );
  }
}

function moverRows(data) {
  return {
    gainers: data.movers?.gainers || [],
    losers: data.movers?.losers || [],
    "week-high": data.ranges?.weekHigh || [],
    "week-low": data.ranges?.weekLow || [],
    "most-active": data.movers?.mostActive || [],
    world: data.world || [],
    fundamental: data.scans?.fundamental || [],
    technical: data.scans?.technical || [],
  };
}

// Load non-default tabs only when opened. A manual refresh invalidates
// previous results and reloads the active tab without fetching hidden tabs.
function useMarketTab(key) {
  const refreshCount = useMarketRefreshCount();
  const [results, setResults] = useState({});
  const result = results[key];
  const current = result?.refreshCount === refreshCount;
  useEffect(() => {
    if (!key || current) return;
    const tab = sections.find((item) => item.key === key);
    const url = tab.params
      ? "/api/market-scans?" + new URLSearchParams(tab.params)
      : "/api/market-today/movers?section=" + key;
    const controller = new AbortController();
    const { signal } = controller;
    fetch(url, { cache: "no-store", signal })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
      .then((payload) => {
        if (signal.aborted) return;
        const rows = tab.params ? payload?.data : moverRows(payload?.data || {})[key];
        setResults((prev) => ({
          ...prev,
          [key]: { refreshCount, rows: rows || [] },
        }));
      });
    return () => controller.abort();
  }, [key, current, refreshCount]);
  return current ? result.rows : undefined;
}

export function MarketTodayMoversTable({ children }) {
  const sectionRef = useRef(null);
  const refreshCount = useMarketRefreshCount();
  const [data, setData] = useState(() => moverRows({}));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const element = sectionRef.current;
    if (!element) return;

    const controller = new AbortController();
    const { signal } = controller;
    async function loadMovers() {
      setLoading(true);
      try {
        const response = await fetch("/api/market-today/movers?section=initial", {
          cache: "no-store",
          signal,
        });
        if (!response.ok) return;
        const payload = await response.json();
        if (!signal.aborted) setData(moverRows(payload.data || {}));
      } catch {
        // Keep the previous rows if a refresh fails.
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }

    if (!("IntersectionObserver" in window)) {
      loadMovers();
      return () => controller.abort();
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        loadMovers();
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [refreshCount]);

  // Spacing, headers and value styles match the screener page table
  // (components/market-mover-data-table.jsx)
  const screenerHeaderClass =
    "text-end text-nowrap py-2 px-2 text-body-emphasis fw-normal";
  const screenerCellClass = "py-2 px-2 text-end text-nowrap";
  const columns = [
    {
      key: "symbol",
      cellTag: "th",
      title: <span className="text-body-emphasis">Company</span>,
      headerClassName: "text-start text-nowrap py-2 px-3 align-bottom",
      cellClassName: "py-3 px-3 text-start text-nowrap",
      render: (stock) => (
        <Link
          prefetch={false}
          href={`/share-price/${stockSlug(stock.symbol)}`}
          className="d-flex align-items-center gap-2 text-nowrap text-decoration-none screener-stock-link text-start"
        >
          <span className="d-flex flex-column w-100 overflow-hidden">
            <span
              className="fw-bold text-truncate primary-hover"
              style={{ maxWidth: "120px" }}
            >
              {stock.symbol || stock.name}
            </span>
            <span
              className="text-muted text-truncate fw-normal"
              style={{ maxWidth: "120px" }}
            >
              <small>{stock.name}</small>
            </span>
          </span>
        </Link>
      ),
    },
    {
      key: "price",
      title: "CMP",
      headerClassName: screenerHeaderClass,
      cellClassName: screenerCellClass,
      render: (stock) => formatNumber(stock.price),
    },
    {
      key: "change",
      title: "Change",
      headerClassName: screenerHeaderClass,
      cellClassName: screenerCellClass,
      render: (stock) => (
        <span
          className={Number(stock.change) < 0 ? "text-danger" : "text-success"}
        >
          {Number(stock.change) > 0 ? "+" : ""}
          {formatNumber(stock.change)}
        </span>
      ),
    },
    {
      key: "percent",
      title: "Chg. %",
      headerClassName: screenerHeaderClass,
      cellClassName: screenerCellClass,
      render: (stock) => <ChangeValue value={stock.percent} percent />,
    },
  ];
  // Extra columns that fill the wide Market Movers table
  const detailColumns = [
    {
      key: "dayRange",
      title: "Day range",
      headerClassName: screenerHeaderClass,
      cellClassName: screenerCellClass,
      render: (stock) => (
        <RangeCell low={stock.low} high={stock.high} current={stock.price} />
      ),
    },
    {
      key: "weekRange",
      title: "52W range",
      headerClassName: screenerHeaderClass,
      cellClassName: screenerCellClass,
      render: (stock) => (
        <RangeCell
          low={stock.weekLow}
          high={stock.weekHigh}
          current={stock.price}
          markerClass="bg-info"
        />
      ),
    },
  ];
  const watchlistColumn = {
    key: "watchlist",
    title: <span className="visually-hidden">Watchlist</span>,
    headerClassName: "d-none",
    cellClassName: "d-none",
    render: (stock) => (
      <WatchlistButton
        coCode={stock.coCode}
        name={stock.symbol || stock.name}
      />
    ),
  };

  return (
    <section
      className="mb-4 mt-4"
      aria-labelledby="market-action-title"
      ref={sectionRef}
    >
      {/* Each table has its own title, so the section heading is for screen
          readers only */}
      <h2 id="market-action-title" className="visually-hidden">
        Market Action
      </h2>
      {loading ? (
        <div className="visually-hidden" role="status">
          Loading market action...
        </div>
      ) : null}

      <div className="row g-4">
        <div className="col-12 col-lg-8 d-flex flex-column gap-4">
          <TabbedStockTable
            title={(active) => (
              <Link
                prefetch={false}
                href={active.href}
                className="text-decoration-none text-body-emphasis title-link"
              >
                Market Movers
                <i className="fa-solid fa-chevron-right ms-1 fa-xs text-muted" />
              </Link>
            )}
            tabs={[
              { ...sections[0], label: "Top Gainers" },
              { ...sections[1], label: "Top Losers" },
              { ...sections[2], label: "52W High" },
              { ...sections[3], label: "52W Low" },
              { ...sections[4], label: "Most Active" },
            ]}
            tabVariant="underline"
            columns={[...columns, ...detailColumns, watchlistColumn]}
            rowsBySection={data}
            loading={loading}
          />

          <TabbedStockTable
            title={(active) => (
              <Link
                prefetch={false}
                href={active.href}
                className="text-decoration-none text-body-emphasis title-link"
              >
                Top Rating Stocks
                <i className="fa-solid fa-chevron-right ms-1 fa-xs text-muted" />
              </Link>
            )}
            tabs={[
              { ...sections[5], label: "Top Fundamental" },
              { ...sections[6], label: "Top Technical" },
              { ...sections[7], label: "Gap Up" },
              { ...sections[8], label: "Gap Down" },
            ]}
            tabVariant="underline"
            columns={[...columns, ...detailColumns, watchlistColumn]}
            rowsBySection={data}
            loading={loading}
            id="scan-gap"
            locked
          />

          {/* Circuits & Performers, Stock Signals (passed in by the page) */}
          {children}
        </div>
        <div className="col-12 col-lg-4">
          <StickySidebar className="d-flex flex-column gap-4">
            <WorldIndicesTable rows={data.world} compact />
            <HomeAdBanner format="rectangle" />
          </StickySidebar>
        </div>
      </div>
    </section>
  );
}
