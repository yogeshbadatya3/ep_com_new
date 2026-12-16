"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CommonTable } from "../../../components/CommonTable";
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
];

// Mobile shows one value column, like the screener page, with the watchlist
// bookmark drawn beside it instead of as its own column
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
      const value = metric.render(stock);
      if (!watchlistColumn) return value;

      return (
        <span className="d-flex align-items-center justify-content-end gap-2">
          {value}
          {watchlistColumn.render(stock)}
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
  loadingTabs = {},
  onTabChange,
  id,
}) {
  const [activeTab, setActiveTab] = useState(tabs[0].key);
  const [metricIndex, setMetricIndex] = useState(0);
  const activeSection = tabs.find((tab) => tab.key === activeTab) ?? tabs[0];
  const selectTab = (tab) => {
    setActiveTab(tab.key);
    onTabChange?.(tab);
  };

  // A tab with a matching `anchor` opens when the page loads at #anchor
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    const tab = tabs.find((item) => item.anchor && item.anchor === hash);
    if (tab) selectTab(tab);
  }, []);
  // `title` may be a function of the active tab, e.g. to link to its screener
  const heading = typeof title === "function" ? title(activeSection) : title;
  // One table for all sizes, spaced like the screener page: on mobile only
  // Company and the price (with the bookmark beside it) show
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
      headerClassName: `d-none d-md-table-cell ${column.headerClassName || ""}`,
      cellClassName: `d-none d-md-table-cell ${column.cellClassName || ""}`,
    })),
  ];
  const rows = (rowsBySection[activeSection.key] ?? []).map((row, index) => {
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

      {locked ? (
        <LoginRequiredSection
          label="Sign in to view Top Rating Stocks"
          preview={renderTable(lockedTableColumns(tableColumns))}
        >
          {renderTable(tableColumns)}
        </LoginRequiredSection>
      ) : (
        renderTable(tableColumns)
      )}
    </article>
  );

  function renderTable(visibleColumns) {
    return (
      <CommonTable
        columns={visibleColumns}
        data={rows}
        caption={activeSection.caption}
        emptyTitle={
          loadingTabs[activeSection.key]
            ? "Loading market data…"
            : "Market data is temporarily unavailable"
        }
        emptyMessage="Please try again shortly."
        tableClassName="small screener-stock-table mb-0"
        containerClassName="border-0"
        containerStyle={{ "--bs-border-radius-lg": "0.5rem" }}
        scrollable={false}
      />
    );
  }
}

export function MarketTodayMoversTable({
  gainers = [],
  losers = [],
  weekHigh = [],
  weekLow = [],
  mostActive = [],
  worldRows = [],
  fundamentalRows = [],
  technicalRows = [],
  children,
}) {
  const sectionRef = useRef(null);
  const refreshCount = useMarketRefreshCount();
  const initialData = {
    gainers,
    losers,
    "week-high": weekHigh,
    "week-low": weekLow,
    "most-active": mostActive,
    world: worldRows,
    fundamental: fundamentalRows,
    technical: technicalRows,
  };
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(!hasAnyRows(initialData));
  const [scanRows, setScanRows] = useState({});
  const [scanLoading, setScanLoading] = useState({});
  const scanRequestedRef = useRef(new Set());

  // Loads a tab backed by /api/market-scans (Gap Up / Gap Down) once
  function loadScanTab(tab) {
    if (!tab.params || scanRequestedRef.current.has(tab.key)) return;
    scanRequestedRef.current.add(tab.key);
    setScanLoading((current) => ({ ...current, [tab.key]: true }));

    fetch(`/api/market-scans?${new URLSearchParams(tab.params)}`, {
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        setScanRows((current) => ({
          ...current,
          [tab.key]: payload?.data || [],
        }));
      })
      .catch(() => scanRequestedRef.current.delete(tab.key))
      .finally(() =>
        setScanLoading((current) => ({ ...current, [tab.key]: false })),
      );
  }

  // A refresh loads the gap tabs that were already opened again
  useEffect(() => {
    if (!refreshCount) return;
    sections
      .filter((tab) => scanRequestedRef.current.delete(tab.key))
      .forEach(loadScanTab);
  }, [refreshCount]);

  useEffect(() => {
    if (!refreshCount && hasAnyRows(initialData)) return undefined;

    const element = sectionRef.current;
    if (!element) return undefined;

    const controller = new AbortController();

    const loadMovers = () => {
      setLoading(true);
      fetch("/api/market-today/movers", {
        cache: "no-store",
        signal: controller.signal,
      })
        .then((response) => (response.ok ? response.json() : null))
        .then((payload) => {
          const next = payload?.data || {};
          setData({
            gainers: next.movers?.gainers || [],
            losers: next.movers?.losers || [],
            "week-high": next.ranges?.weekHigh || [],
            "week-low": next.ranges?.weekLow || [],
            "most-active": next.movers?.mostActive || [],
            world: next.world || [],
            fundamental: next.scans?.fundamental || [],
            technical: next.scans?.technical || [],
          });
        })
        .catch((error) => {
          if (error.name !== "AbortError") {
            setData(initialData);
          }
        })
        .finally(() => setLoading(false));
    };

    if (!("IntersectionObserver" in window)) {
      loadMovers();
      return () => controller.abort();
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        loadMovers();
        observer.disconnect();
      },
      { rootMargin: "300px 0px" },
    );

    observer.observe(element);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [refreshCount]);

  const rowsBySection = {
    gainers: data.gainers,
    losers: data.losers,
    "week-high": data["week-high"],
    "week-low": data["week-low"],
    "most-active": data["most-active"],
    fundamental: data.fundamental,
    technical: data.technical,
    ...scanRows,
  };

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
  ];
  const watchlistColumn = {
    key: "watchlist",
    title: <span className="visually-hidden">Watchlist</span>,
    headerClassName: "py-2 ps-2 pe-3",
    cellClassName: "py-2 ps-2 pe-3 text-end",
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
        <div className="small text-secondary mb-3" role="status">
          Loading market action...
        </div>
      ) : null}

      <div className="row g-4">
        <div className="col-12 col-lg-8 d-flex flex-column gap-4">
          <TabbedStockTable
            title={(active) => (
              <Link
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
            rowsBySection={rowsBySection}
          />

          <TabbedStockTable
            title={(active) => (
              <Link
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
            rowsBySection={rowsBySection}
            loadingTabs={scanLoading}
            onTabChange={loadScanTab}
            id="scan-gap"
            locked
          />

          {/* Circuits & Performers, Stock Signals (passed in by the page) */}
          {children}
        </div>
        <div className="col-12 col-lg-4">
          <StickySidebar className="d-flex flex-column gap-4">
            <WorldIndicesTable rows={data.world} compact />
          </StickySidebar>
        </div>
      </div>
    </section>
  );
}

function hasAnyRows(data) {
  return Object.values(data).some((rows) => Array.isArray(rows) && rows.length);
}
