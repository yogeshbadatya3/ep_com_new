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
import { marketScanHref } from "../../../lib/market-scan-pages";

// Performer tabs also take a duration, picked from these buttons
const durations = [
  { label: "1M", value: "1month" },
  { label: "3M", value: "3months" },
  { label: "6M", value: "6months" },
  { label: "1Y", value: "1year" },
  { label: "2Y", value: "2years" },
  { label: "3Y", value: "3years" },
];

// Each group is one tabbed table. `locked` tables stay blurred until sign-in,
// and a tab's `anchor` keeps the old #scan-* links working and opens that tab.
const tableGroups = [
  {
    key: "movers",
    title: "Circuits & Performers",
    tabs: [
      {
        key: "circuit-upper",
        slug: "upper-circuit",
        label: "Upper Circuit",
        scan: "circuit",
        params: { performersType: "upper" },
        anchor: "scan-circuit",
      },
      {
        key: "circuit-lower",
        slug: "lower-circuit",
        label: "Lower Circuit",
        scan: "circuit",
        params: { performersType: "lower" },
      },
      {
        key: "performance-out",
        slug: "out-performers",
        label: "Out Performers",
        scan: "performance",
        params: { performersType: "out" },
        withDuration: true,
        anchor: "scan-performance",
      },
      {
        key: "performance-under",
        slug: "under-performers",
        label: "Under Performers",
        scan: "performance",
        params: { performersType: "under" },
        withDuration: true,
      },
    ],
  },
  {
    key: "signals",
    title: "Stock Signals",
    locked: true,
    tabs: [
      {
        key: "morning-bullish",
        slug: "bullish-stocks",
        label: "Bullish",
        scan: "morning",
        params: { type: "bullish" },
        anchor: "scan-morning",
      },
      {
        key: "morning-bearish",
        slug: "bearish-stocks",
        label: "Bearish",
        scan: "morning",
        params: { type: "bearish" },
      },
      {
        key: "trend-up",
        slug: "up-trend-stocks",
        label: "Up Trend",
        scan: "trend",
        params: { upDownTrendType: "up_trend" },
        anchor: "scan-trend",
      },
      {
        key: "trend-down",
        slug: "down-trend-stocks",
        label: "Down Trend",
        scan: "trend",
        params: { upDownTrendType: "down_trend" },
      },
      {
        key: "near52-high",
        slug: "near-52-week-high",
        label: "Near 52W High",
        scan: "near52",
        params: { hLType: "high" },
        anchor: "scan-near52",
      },
      {
        key: "near52-low",
        slug: "near-52-week-low",
        label: "Near 52W Low",
        scan: "near52",
        params: { hLType: "low" },
      },
    ],
  },
];

// Tab the page's #hash points at in a group, else its first tab
function initialTab(group) {
  const hash =
    typeof window === "undefined" ? "" : window.location.hash.slice(1);
  return (
    group.tabs.find((tab) => tab.anchor && tab.anchor === hash) ?? group.tabs[0]
  );
}

const numberFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const integerFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});
const formatNumber = (value) =>
  Number.isFinite(Number(value)) ? numberFormatter.format(Number(value)) : "—";
const formatVolume = (value) =>
  Number.isFinite(Number(value)) ? integerFormatter.format(Number(value)) : "—";
const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function Change({ value, percent }) {
  const number = Number(value);
  return (
    <span
      className={
        number > 0
          ? "text-success"
          : number < 0
            ? "text-danger"
            : "text-secondary"
      }
    >
      {formatNumber(value)}
      {percent && Number.isFinite(number) ? "%" : ""}
    </span>
  );
}

const baseColumns = [
  {
    key: "name",
    title: "Company",
    cellTag: "th",
    headerClassName: "text-start py-2 px-3",
    cellClassName: "py-2 px-3",
    render: (row) => (
      <Link
        prefetch={false}
        className="d-flex flex-column text-decoration-none text-reset"
        href={`/share-price/${slugify(row.symbol)}`}
      >
        <span className="fw-bold text-truncate" style={{ maxWidth: 120 }}>
          {row.symbol || row.name}
        </span>
        {row.symbol ? (
          <small className="text-muted text-truncate" style={{ maxWidth: 120 }}>
            {row.name}
          </small>
        ) : null}
      </Link>
    ),
  },
  {
    key: "price",
    title: "CMP",
    headerClassName: "text-end py-2 px-3",
    cellClassName: "text-end py-2 px-3",
    render: (row) => formatNumber(row.price),
  },
  {
    key: "change",
    title: "Chg",
    headerClassName: "text-end py-2 px-3",
    cellClassName: "text-end py-2 px-3",
    render: (row) => <Change value={row.change} />,
  },
  {
    key: "percent",
    title: "Chg (%)",
    headerClassName: "text-end py-2 px-3",
    cellClassName: "text-end py-2 px-3",
    render: (row) => <Change value={row.percent} percent />,
  },
  // { key: "open", title: "Open", headerClassName: "text-end py-2", cellClassName: "text-end py-2", render: (row) => formatNumber(row.open) },
  // { key: "high", title: "High", headerClassName: "text-end py-2", cellClassName: "text-end py-2", render: (row) => formatNumber(row.high) },
  // { key: "low", title: "Low", headerClassName: "text-end py-2", cellClassName: "text-end py-2", render: (row) => formatNumber(row.low) },
  // { key: "previousClose", title: "Prev. Close", headerClassName: "text-end py-2", cellClassName: "text-end py-2", render: (row) => formatNumber(row.previousClose) },
];

const scanColumns = [
  ...baseColumns,
  // { key: "weekHigh", title: "52W High", headerClassName: "text-end py-2", cellClassName: "text-end py-2", render: (row) => formatNumber(row.weekHigh) },
  // { key: "weekLow", title: "52W Low", headerClassName: "text-end py-2", cellClassName: "text-end py-2", render: (row) => formatNumber(row.weekLow) },
];

const ratingColumns = [
  ...baseColumns,
  // { key: "volume", title: "Volume", headerClassName: "text-end py-2", cellClassName: "text-end py-2", render: (row) => formatVolume(row.volume) },
  // { key: "rating", title: "Rating", headerClassName: "text-end py-2", cellClassName: "text-end py-2", render: (row) => row.rating || "—" },
];

const watchlistColumn = {
  key: "watchlist",
  title: <span className="visually-hidden">Watchlist</span>,
  headerClassName: "d-none",
  cellClassName: "d-none",
  render: (row) => (
    <WatchlistButton coCode={row.coCode} name={row.symbol || row.name} />
  ),
};

// Spacing, headers and value styles match the screener page table
// (components/market-mover-data-table.jsx)
const screenerHeaderClass =
  "text-end text-nowrap py-2 px-2 text-body-emphasis fw-normal";
const screenerCellClass = "py-2 px-2 text-end text-nowrap";

const insightColumns = [
  {
    key: "symbol",
    cellTag: "th",
    title: <span className="text-body-emphasis">Company</span>,
    headerClassName: "text-start text-nowrap py-2 px-3 align-bottom",
    cellClassName: "py-3 px-3 text-start text-nowrap",
    render: (row) => (
      <Link
        prefetch={false}
        className="d-flex align-items-center gap-2 text-nowrap text-decoration-none screener-stock-link primary-hover text-start"
        href={`/share-price/${slugify(row.symbol)}`}
      >
        <span className="d-flex flex-column w-100 overflow-hidden">
          <span className="fw-bold text-truncate" style={{ maxWidth: "120px" }}>
            {row.symbol || row.name}
          </span>
          <span
            className="text-muted text-truncate fw-normal"
            style={{ maxWidth: "120px" }}
          >
            <small>{row.name}</small>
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
    render: (row) => formatNumber(row.price),
  },
  {
    key: "change",
    title: "Change",
    headerClassName: screenerHeaderClass,
    cellClassName: screenerCellClass,
    render: (row) => (
      <span className={Number(row.change) < 0 ? "text-danger" : "text-success"}>
        {Number(row.change) > 0 ? "+" : ""}
        {formatNumber(row.change)}
      </span>
    ),
  },
  {
    key: "percent",
    title: "Chg. %",
    headerClassName: screenerHeaderClass,
    cellClassName: screenerCellClass,
    render: (row) => <Change value={row.percent} percent />,
  },
  {
    key: "dayRange",
    title: "Day range",
    headerClassName: screenerHeaderClass,
    cellClassName: screenerCellClass,
    render: (row) => (
      <RangeCell low={row.low} high={row.high} current={row.price} />
    ),
  },
  {
    key: "weekRange",
    title: "52W range",
    headerClassName: screenerHeaderClass,
    cellClassName: screenerCellClass,
    render: (row) => (
      <RangeCell
        low={row.weekLow}
        high={row.weekHigh}
        current={row.price}
        markerClass="bg-info"
      />
    ),
  },
  {
    ...watchlistColumn,
    headerClassName: "d-none",
    cellClassName: "d-none",
  },
];

// Values the mobile column can show; tapping its header moves to the next one
const mobileMetrics = [
  {
    label: "CMP",
    render: (row) => {
      const change = Number(row.change);
      const changeColor =
        change < 0 ? "danger" : change > 0 ? "success" : "secondary";

      return (
        <span className="d-flex w-100 flex-column align-items-end">
          <span>{formatNumber(row.price)}</span>
          <span className={`small text-${changeColor}`}>
            {formatNumber(row.change)} ({formatNumber(row.percent)}%)
          </span>
        </span>
      );
    },
  },
  {
    label: "Day range",
    render: (row) => (
      <RangeCell low={row.low} high={row.high} current={row.price} />
    ),
  },
  {
    label: "52W range",
    render: (row) => (
      <RangeCell
        low={row.weekLow}
        high={row.weekHigh}
        current={row.price}
        markerClass="bg-info"
      />
    ),
  },
];

// One table for all sizes, spaced like the screener page: on mobile only
// Company and one value column show, with the hidden bookmark retained.
function insightTableColumns(metricIndex, onNextMetric) {
  const metric = mobileMetrics[metricIndex % mobileMetrics.length];

  return [
    insightColumns[0],
    {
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
      headerClassName: "d-md-none text-end text-nowrap py-2 px-3",
      cellClassName: "d-md-none py-2 px-3 text-end text-nowrap",
      render: (row) => (
        <span className="d-flex align-items-center justify-content-end gap-2">
          {metric.render(row)}
          <span className="d-none">{watchlistColumn.render(row)}</span>
        </span>
      ),
    },
    ...insightColumns.slice(1).map((column) => ({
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
}

export function MarketScanTables({ initialData = {} }) {
  const refreshCount = useMarketRefreshCount();
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState({});
  const [activeTabs, setActiveTabs] = useState(() =>
    Object.fromEntries(
      tableGroups.map((group) => [group.key, group.tabs[0].key]),
    ),
  );
  const [duration, setDuration] = useState(durations[0].value);
  // Which mobile value column each table shows (tapping its header cycles it)
  const [metricIndexes, setMetricIndexes] = useState({});
  const sectionRef = useRef(null);
  const initialLoadStartedRef = useRef(false);
  const requests = useRef(new Map());

  useEffect(() => {
    const pending = requests.current;
    return () => {
      pending.forEach((controller) => controller.abort());
      pending.clear();
      initialLoadStartedRef.current = false;
    };
  }, []);

  async function loadTab(tab, tabDuration = duration) {
    const group = tableGroups.find((item) => item.tabs.includes(tab));
    const key = group.key;
    requests.current.get(key)?.abort();
    const controller = new AbortController();
    requests.current.set(key, controller);
    setLoading((current) => ({ ...current, [key]: true }));
    setData((current) => ({ ...current, [key]: [] }));
    try {
      const query = new URLSearchParams({
        scan: tab.scan,
        ...tab.params,
        ...(tab.withDuration ? { duration: tabDuration } : {}),
      });
      const response = await fetch("/api/market-scans?" + query, {
        cache: "no-store",
        signal: controller.signal,
      });
      const payload = response.ok ? await response.json() : { data: [] };
      if (!controller.signal.aborted) {
        setData((current) => ({ ...current, [key]: payload.data || [] }));
      }
    } catch {
      // The current table remains empty on failure.
    } finally {
      if (!controller.signal.aborted) {
        requests.current.delete(key);
        setLoading((current) => ({ ...current, [key]: false }));
      }
    }
  }

  function selectTab(group, tab) {
    setActiveTabs((current) => ({ ...current, [group.key]: tab.key }));
    loadTab(tab);
  }

  function selectDuration(tab, value) {
    setDuration(value);
    loadTab(tab, value);
  }

  // Opens the tab an old #scan-* link points at (after hydration)
  useEffect(() => {
    setActiveTabs(
      Object.fromEntries(
        tableGroups.map((group) => [group.key, initialTab(group).key]),
      ),
    );
  }, []);

  useEffect(() => {
    const element = sectionRef.current;
    if (!element || initialLoadStartedRef.current) return undefined;

    const loadInitialScans = () => {
      if (initialLoadStartedRef.current) return;
      initialLoadStartedRef.current = true;
      tableGroups.forEach((group) => loadTab(initialTab(group)));
    };

    if (!("IntersectionObserver" in window)) {
      loadInitialScans();
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        loadInitialScans();
        observer.disconnect();
      },
      { rootMargin: "300px 0px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // A refresh reloads the open tabs; other tabs reload when next selected
  useEffect(() => {
    if (!refreshCount || !initialLoadStartedRef.current) return;
    tableGroups.forEach((group) =>
      loadTab(
        group.tabs.find((tab) => tab.key === activeTabs[group.key]) ??
          group.tabs[0],
      ),
    );
  }, [refreshCount]);

  function renderDurations(group, tab, className) {
    return (
      <div
        className={`btn-group btn-group-sm flex-shrink-0 ${className}`}
        role="group"
        aria-label="Performance duration"
      >
        {durations.map((option) => {
          const active = option.value === duration;

          return (
            <button
              key={option.value}
              type="button"
              className={`btn ${active ? "btn-secondary" : "btn-outline-secondary"}`}
              aria-pressed={active}
              disabled={Boolean(loading[group.key])}
              onClick={() => selectDuration(tab, option.value)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    );
  }

  function groupColumns(group) {
    return insightTableColumns(metricIndexes[group.key] || 0, () =>
      setMetricIndexes((current) => ({
        ...current,
        [group.key]: (current[group.key] || 0) + 1,
      })),
    );
  }

  function renderTable(group, tab, columns) {

    return (
      <CommonTable
        columns={columns}
        data={data[group.key] || []}
        caption={tab.label}
        emptyTitle="Loading market data…"
        emptyMessage="Please try again shortly."
        containerClassName="border-0"
        containerStyle={{ "--bs-border-radius-lg": "0.5rem" }}
        tableClassName="small screener-stock-table mb-0"
        scrollable={false}
      />
    );
  }

  return (
    <section aria-labelledby="market-scans-title" ref={sectionRef}>
      <div className="row g-4">
        {tableGroups.map((group) => {
          const activeTab =
            group.tabs.find((tab) => tab.key === activeTabs[group.key]) ??
            group.tabs[0];

          return (
            <article
              className="col-12 position-relative"
              id={`scan-${group.key}`}
              style={{ scrollMarginTop: 110 }}
              key={group.key}
            >
              {group.tabs
                .filter((tab) => tab.anchor)
                .map((tab) => (
                  <span
                    key={tab.anchor}
                    id={tab.anchor}
                    className="position-absolute top-0"
                    style={{ scrollMarginTop: 110 }}
                    aria-hidden="true"
                  />
                ))}
              {/* Duration buttons (performer tabs) sit below the tabs on
                  mobile and right of the tabs from md up */}
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2 pb-1">
                <h3 className="h5 fw-bold mb-0 text-body-emphasis">
                  <Link
                    prefetch={false}
                    href={marketScanHref(activeTab.slug, duration)}
                    className="text-decoration-none text-body-emphasis title-link"
                  >
                    {group.title}
                    <i
                      className="fa-solid fa-chevron-right ms-1 fa-xs text-muted"
                      aria-hidden="true"
                    />
                  </Link>
                </h3>
              </div>
              <div
                className={`d-flex align-items-center gap-3 ${
                  activeTab.withDuration ? "mb-3 mb-md-0" : ""
                }`}
              >
                <nav
                  className="nav d-flex flex-nowrap gap-3 gap-md-4 border-bottom overflow-x-auto flex-grow-1"
                  role="tablist"
                  aria-label={`${group.title} tabs`}
                  style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                >
                  {group.tabs.map((tab) => {
                    const isActive = tab.key === activeTab.key;

                    return (
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        key={tab.key}
                        onClick={() => selectTab(group, tab)}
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

                {activeTab.withDuration
                  ? renderDurations(group, activeTab, "d-none d-md-inline-flex")
                  : null}
              </div>

              {activeTab.withDuration
                ? renderDurations(group, activeTab, "d-md-none mb-2")
                : null}

              {/* {group.locked && (data[group.key] || []).length > 0 ? (
                <LoginRequiredSection
                  centerLock
                  label={`Sign in to view ${group.title}`}
                  message={`Sign in to view ${group.title.toLowerCase()}.`}
                  preview={renderTable(
                    group, activeTab,
                    lockedTableColumns(groupColumns(group)),
                  )}
                >
                  {renderTable(group, activeTab, groupColumns(group))}
                </LoginRequiredSection>
              ) : ( */}
                {renderTable(group, activeTab, groupColumns(group))}
              {/* )} */}
            </article>
          );
        })}
      </div>
    </section>
  );
}
