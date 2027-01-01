"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  LoginRequiredSection,
  lockedTableColumns,
} from "./auth/LoginRequiredSection";
import { BootstrapPageShell } from "./bootstrap-page-shell";
import { CommonTable } from "./CommonTable";
import { RangeCell } from "./market-mover-data-table";
import { WatchlistButton } from "./watchlist-button";
import { MarketIndexStrip } from "../components/market-index-strip";
import DhanIndexActions from "./DhanIndexActions";
import { ScreenerIcon } from "./home-screener-icon";
import { HomeSectionImage, useHomeSectionImages } from "./home-section-images";
import { StickySidebar } from "./common/sticky-sidebar";
import { PortfolioPromoCarousel } from "./common/common-sidebar";
import { HomeAdBanner } from "./home-ad-banner";
import { NewsRelatedStocks } from "../app/(public)/news/news-sidebar";
import {
  homeHeroImageProps,
  isHomeHeroPhoto,
} from "../lib/page-data/home-hero.mjs";

// Unrelated feed updates shouldn't rebuild the index polylines or the promos.
const HomeIndexStrip = memo(MarketIndexStrip);
const HomePortfolioPromo = memo(PortfolioPromoCarousel);
const StockMarketJournal = memo(
  dynamic(() => import("./home-stock-market-journal"), {
    loading: () => <div className="py-4" aria-hidden="true" />,
  }),
);

const numberFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const breadthFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});
const investmentFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});
const ipoMonthFormatter = new Intl.DateTimeFormat("en-US", { month: "short" });
const weekdayFormatter = new Intl.DateTimeFormat("en-IN", { weekday: "short" });
const calendarLabelFormatter = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
const calendarMonthFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  year: "numeric",
});

function formatNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? numberFormatter.format(number) : "—";
}

function formatSignedNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return `${number > 0 ? "+" : ""}${numberFormatter.format(number)}`;
}

function formatRatingScore(value) {
  if (value == null || String(value).trim() === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return Number.isInteger(number) ? String(number) : number.toFixed(1);
}

function formatOverallRating(value) {
  if (value == null || String(value).trim() === "") return "—";
  const number = Number(value);
  return Number.isFinite(number)
    ? number.toFixed(2).replace(/\.?0+$/, "")
    : "—";
}

// A server action that is cut off (dev server recompiling or restarting, the
// page being left, the connection dropping) rejects with a TypeError such as
// "Failed to fetch". Each section already falls back to empty data, so that
// is logged as a warning; any other failure is still a real error.
function logLoadError(message, error) {
  if (
    error instanceof TypeError &&
    /failed to fetch|network|load failed/i.test(error.message)
  ) {
    console.warn(`${message} (request interrupted)`);
    return;
  }
  console.error(message, error);
}

function formatBreadthCount(value) {
  return Number.isFinite(value) ? breadthFormatter.format(value) : "—";
}

function HeroPhoto({ src, alt }) {
  const [failed, setFailed] = useState(false);
  const [fit, setFit] = useState("contain");
  const optimize = !failed && isHomeHeroPhoto(src);
  return (
    <Image
      src={src}
      alt={alt}
      className={`w-100 h-100 d-block border rounded-2 object-fit-${fit}`}
      {...homeHeroImageProps}
      unoptimized={!optimize}
      priority
      fetchPriority="high"
      onLoad={(event) => {
        const image = event.currentTarget;
        setFit(
          image.naturalWidth / image.naturalHeight <= 1.3 ? "contain" : "cover",
        );
      }}
      onError={optimize ? () => setFailed(true) : undefined}
    />
  );
}

function NewsListPhoto({ src, alt = "", sizes = "80px" }) {
  const [fit, setFit] = useState("contain");

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      className={`object-fit-${fit}`}
      onLoad={(event) => {
        const image = event.currentTarget;
        setFit(
          image.naturalWidth / image.naturalHeight <= 1.3 ? "contain" : "cover",
        );
      }}
    />
  );
}

function PressableLink({ className = "", ...props }) {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Link
      prefetch={false}
      {...props}
      className={`${className}${isPressed ? " opacity-75" : ""}`}
      onPointerDown={() => setIsPressed(true)}
      onPointerUp={() => setIsPressed(false)}
      onPointerLeave={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
    />
  );
}

function PressableAnchor({ className = "", ...props }) {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <a
      {...props}
      className={`${className}${isPressed ? " opacity-75" : ""}`}
      onPointerDown={() => setIsPressed(true)}
      onPointerUp={() => setIsPressed(false)}
      onPointerLeave={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
    />
  );
}

function MarketActionTabbedTable({
  group,
  columns,
  columnsForTab,
  mobileColumnsForTab,
  tableStyleForTab,
  scrollableForTab,
  mobileColumns,
  rowsByTab,
  loadingTabs,
  onTabChange,
  tabVariant = "buttons",
  showTitle = true,
  lockedColumns,
  lockedMobileColumns,
  // Narrow tables use a fixed layout; wide ones size columns to content
  tableStyle = { width: "100%", minWidth: 0, tableLayout: "fixed" },
}) {
  const [activeTab, setActiveTab] = useState(group.tabs[0].key);
  const active =
    group.tabs.find((tab) => tab.key === activeTab) ?? group.tabs[0];
  const loading = Boolean(loadingTabs?.[active.key]);

  return (
    <article>
      <div
        className={`d-flex flex-column align-items-start gap-2 ${tabVariant === "underline" ? "" : "mb-2"
          }`}
      >
        {showTitle && (
          <PressableLink
            href={active.href}
            className="text-decoration-none text-reset"
          >
            <h2 className="fs-4 fw-semibold mb-1 mb-0 text-nowrap title-link">
              {group.title}
              <i
                className="fa-solid fa-chevron-right ms-2 fa-xs text-muted"
                aria-hidden="true"
              />
            </h2>
          </PressableLink>
        )}
        {tabVariant === "underline" ? (
          <nav
            className="nav d-flex flex-nowrap gap-3 gap-md-4 border-bottom w-100 overflow-x-auto"
            role="tablist"
            aria-label={`${group.title} tabs`}
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {group.tabs.map((tab) => {
              const isActive = tab.key === active.key;

              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  key={tab.key}
                  onClick={() => {
                    if (isActive) return;
                    setActiveTab(tab.key);
                    onTabChange?.(tab.key);
                  }}
                  style={{ fontSize: "15px" }}
                  className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 border-top-0 border-start-0 border-end-0 px-0 py-2 bg-transparent ${isActive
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
            className="btn-group btn-group-sm mt-2 mt-xl-0"
            role="group"
            aria-label={`${group.title} tabs`}
          >
            {group.tabs.map((tab) => {
              const isActive = tab.key === active.key;

              return (
                <button
                  aria-pressed={isActive}
                  className={`btn ${isActive ? "btn-dark text-white" : "btn-outline-dark"}`}
                  key={tab.key}
                  onClick={() => {
                    if (isActive) return;
                    setActiveTab(tab.key);
                    onTabChange?.(tab.key);
                  }}
                  style={{ fontSize: "15px" }}
                  type="button"
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {/* {lockedColumns && (rowsByTab[active.key] || []).length > 0 ? (
        <LoginRequiredSection
          centerLock
          label={`Sign in to view ${group.title}`}
          message="Sign in to view the stock's insight."
          preview={renderTable(lockedColumns, lockedMobileColumns)}
        >
          {renderTable(columns, mobileColumns)}
        </LoginRequiredSection>
      ) : (
        renderTable(columns, mobileColumns)
      )} */}
      {renderTable(columns, mobileColumns)}
    </article>
  );

  function renderTable(tableColumns, tableMobileColumns) {
    const resolvedColumns = columnsForTab?.(active.key) ?? tableColumns;
    const resolvedMobileColumns =
      mobileColumnsForTab?.(active.key) ?? tableMobileColumns;
    const resolvedTableStyle = tableStyleForTab?.(active.key) ?? tableStyle;
    return (
      <CommonTable
        columns={resolvedColumns}
        mobileColumns={resolvedMobileColumns}
        data={rowsByTab[active.key] || []}
        caption={`${active.label} stocks`}
        // emptyTitle="No data"
        emptyTitle="Loading market data…"
        emptyMessage="Please try again shortly."
        tableClassName="small screener-stock-table mb-0"
        containerClassName="border-0 border-bottom bg-white"
        tableStyle={resolvedTableStyle}
        // Columns carry their own mobile/desktop classes and screener
        // spacing, so skip the compact table's tighter mobile layout
        compactMobile={Boolean(resolvedMobileColumns)}
        scrollable={scrollableForTab?.(active.key) ?? false}
        pagination={false}
      />
    );
  }
}

function stockSlug(symbol) {
  return String(symbol ?? "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function weeklySectorCode(group) {
  return String(
    group?.sectorCode ?? group?.SectorCode ?? group?.code ?? group?.id ?? "",
  ).trim();
}

function weeklySectorName(group) {
  return String(
    group?.sector ??
    group?.sectorName ??
    group?.SectorName ??
    group?.name ??
    "",
  ).trim();
}

function mergeWeeklySectors(currentSectors, nextSectors) {
  const currentByCode = new Map(
    (Array.isArray(currentSectors) ? currentSectors : [])
      .map((group) => [weeklySectorCode(group), group])
      .filter(([code]) => code),
  );

  return (Array.isArray(nextSectors) ? nextSectors : []).map((group) => {
    const code = weeklySectorCode(group);
    const current = currentByCode.get(code);
    const currentStocks = Array.isArray(current?.stocks) ? current.stocks : [];
    const nextStocks = Array.isArray(group?.stocks) ? group.stocks : [];

    return currentStocks.length > 0 && nextStocks.length === 0
      ? { ...group, stocks: currentStocks }
      : group;
  });
}

function getPreviousClose(directValue, price, change) {
  if (directValue !== undefined && directValue !== null && directValue !== "") {
    return directValue;
  }
  const numericPrice = Number(price);
  const numericChange = Number(change);
  return Number.isFinite(numericPrice) && Number.isFinite(numericChange)
    ? numericPrice - numericChange
    : null;
}

function pickNumber(row, keys) {
  for (const key of keys) {
    const value = row?.[key];
    if (value !== undefined && value !== null && value !== "") {
      const n = Number(value);
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}

function normalizeMoverRow(row) {
  const isWeekRangeRow =
    row.B52HIGH !== undefined ||
    row.N52HIGH !== undefined ||
    row.B52LOW !== undefined ||
    row.N52LOW !== undefined;

  const openKeys = [
    "Open_Price",
    "open_Price",
    "open_price",
    "OpenPrice",
    "openPrice",
    "Open",
    "open",
    "DayOpen",
    "dayOpen",
    "DAYOPEN",
    "Day_Open",
  ];
  const highKeys = [
    "high_price",
    "High_Price",
    "HighPrice",
    "highPrice",
    "High",
    "high",
    "DayHigh",
    "dayHigh",
    "DAYHIGH",
    "Day_High",
  ];
  const lowKeys = [
    "low_price",
    "Low_Price",
    "LowPrice",
    "lowPrice",
    "Low",
    "low",
    "DayLow",
    "dayLow",
    "DAYLOW",
    "Day_Low",
    "dlow",
    "DLow",
  ];
  const priceKeys = [
    "close_price",
    "Close_price",
    "Close_Price",
    "ClosePrice",
    "closePrice",
    "Price",
    "price",
    "Close",
    "close",
    "LTP",
    "ltp",
  ];
  const changeKeys = [
    "netchg",
    "NetChg",
    "net_chg",
    "diff",
    "Diff",
    "Change",
    "pChange",
    "change",
  ];
  const changePercentKeys = [
    "perchg",
    "PerChg",
    "pChange",
    "PChange",
    "change",
    "ChangePercent",
    "percent",
  ];
  const prevCloseKeys = [
    "PrevClose",
    "prevClose",
    "prev_close",
    "prv_price",
    "PrevPrice",
    "PreviousClose",
    "previousClose",
  ];

  if (isWeekRangeRow) {
    const level =
      row.N52HIGH ?? row.B52HIGH ?? row.N52LOW ?? row.B52LOW ?? null;
    const price = pickNumber(row, priceKeys);
    const change = pickNumber(row, changeKeys);

    return {
      key: row.sc_code || row.Symbol || row.symbol,
      coCode: row.co_code ?? row.CO_CODE ?? row.Co_Code ?? row.coCode,
      symbol: row.symbol || row.Symbol,
      name: row.lname || row.Lname || row.co_name || row.Co_Name,
      price,
      open: pickNumber(row, openKeys),
      high: pickNumber(row, highKeys),
      low: pickNumber(row, lowKeys),
      previousClose: getPreviousClose(null, price, change),
      change,
      changePercent: change,
      weekHigh: row.N52HIGH ?? row.B52HIGH ?? level,
      weekLow: row.N52LOW ?? row.B52LOW ?? level,
    };
  }

  const price = pickNumber(row, priceKeys);
  const change = pickNumber(row, changeKeys);

  return {
    key: row.sc_code || row.Symbol || row.symbol,
    coCode: row.co_code ?? row.CO_CODE ?? row.Co_Code ?? row.coCode,
    symbol: row.symbol || row.Symbol,
    name: row.lname || row.Lname || row.co_name || row.Co_Name,
    price,
    open: pickNumber(row, openKeys),
    high: pickNumber(row, highKeys),
    low: pickNumber(row, lowKeys),
    previousClose: getPreviousClose(
      pickNumber(row, prevCloseKeys),
      price,
      change,
    ),
    change,
    changePercent: pickNumber(row, changePercentKeys),
    weekHigh:
      row["52WeekHigh"] ||
      row["HI_52_WK"] ||
      row.N52HIGH ||
      row.B52HIGH ||
      row.weekHigh ||
      row.high52,
    weekLow:
      row["52WeekLow"] ||
      row["LO_52_WK"] ||
      row.N52LOW ||
      row.B52LOW ||
      row.weekLow ||
      row.low52,
  };
}

function MoverChangePercent({ value }) {
  const number = Number(value);
  const color = number < 0 ? "danger" : number > 0 ? "success" : "secondary";
  return (
    <span className={`d-inline-flex align-items-center text-${color}`}>
      {formatNumber(number)}%
    </span>
  );
}

// Helper: current week range (e.g. August 24,2026 – August 28,2026)
function getCurrentWeekRange() {
  const now = new Date();
  const day = now.getDay(); // 0 = Sunday
  const diffToMonday = day === 0 ? -6 : 1 - day;

  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);

  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4);

  const format = (d) =>
    d
      .toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
      .replace(",", "");

  return `${format(monday)} – ${format(friday)}`;
}

const WEEK_RANGE = getCurrentWeekRange();

const moverTabs = [
  ["top-gainers", "Top Gainers"],
  ["top-losers", "Top Losers"],
  ["52-week-high", "52W High"],
  ["52-week-low", "52W Low"],
  ["most-active-stocks", "Most Active"],
];

const marketActionTableGroups = [
  {
    title: "Top Gainers / Losers",
    tabs: [
      {
        key: "top-gainers",
        label: "Top Gainers",
        href: "/screener/top-gainers",
      },
      { key: "top-losers", label: "Top Losers", href: "/screener/top-losers" },
    ],
  },
  {
    title: "52 Week High / Low",
    tabs: [
      {
        key: "52-week-high",
        label: "52W High",
        href: "/screener/52-week-high-stocks",
      },
      {
        key: "52-week-low",
        label: "52W Low",
        href: "/screener/52-week-low-stocks",
      },
    ],
  },
];
// Mobile shows all market action tables as one tabbed table.
const marketActionMergedGroup = {
  title: "Market Action",
  tabs: [
    ...marketActionTableGroups.flatMap((group) => group.tabs),
    {
      key: "most-active-stocks",
      label: "Most Active",
      href: "/screener/most-active-stocks",
    },
  ],
};

// Same scans as the Market Today page, read from /api/market-scans.
const marketScanTableGroups = [
  {
    title: "Top Rating Stocks",
    tabs: [
      {
        key: "technical",
        label: "Top Technical",
        href: "/screener/top-technical-rating",
        params: { scan: "technical" },
      },
      {
        key: "fundamental",
        label: "Top Fundamental",
        href: "/screener/top-fundamental-rating",
        params: { scan: "fundamental" },
      },
    ],
  },
  {
    title: "Near 52 Week High / Low",
    tabs: [
      {
        key: "near52-high",
        label: "Near 52W High",
        href: "/screener/near-52-week-high",
        params: { scan: "near52", hLType: "high" },
      },
      {
        key: "near52-low",
        label: "Near 52W Low",
        href: "/screener/near-52-week-low",
        params: { scan: "near52", hLType: "low" },
      },
    ],
  },
];
const marketScanTabs = marketScanTableGroups.flatMap((group) => group.tabs);
// Mobile shows both scan groups as one tabbed table.
const marketScanMergedGroup = { title: "Stock Insights", tabs: marketScanTabs };

const FALLBACK_UPDATED_LABEL = "--";
const DEFAULT_NEWS_CATEGORY = "markets";
const MUST_READS_CATEGORY = "must-reads";

const newsCategories = [
  { name: "India", icon: "fa-solid fa-bolt", slug: "india" },
  { name: "World", icon: "fa-solid fa-leaf", slug: "world" },
  { name: "Business", icon: "fa-solid fa-industry", slug: "business" },
  { name: "Economy", icon: "fa-solid fa-droplet", slug: "economy" },
  { name: "Technology", icon: "fa-solid fa-chart-line", slug: "technology" },
  { name: "Startup", icon: "fa-solid fa-chart-line", slug: "startups" },
];
const homeNewsCategories = newsCategories.filter(({ slug }) =>
  ["india", "world", "business", "technology"].includes(slug),
);
const screenerPills = [
  {
    name: "Penny Stocks",
    link: "/screener/penny-stocks-list-in-india",
    icon: "trend",
    color: "danger",
  },
  {
    name: "Bullish / Bearish Stocks",
    link: "/screener/bullish-stocks",
    icon: "market",
    color: "warning",
  },
  {
    name: "Gap Up / Down",
    link: "/screener/gap-up-stocks",
    icon: "gap",
    color: "primary",
  },
  {
    name: "Continuous Trend",
    link: "/screener/up-trend-stocks",
    icon: "trend",
    color: "success",
  },
  {
    name: "Market Prediction",
    link: "/prediction",
    icon: "target",
    color: "info",
  },
  {
    name: "Market Calendar",
    link: "/market-calendar",
    icon: "calendar",
    color: "primary",
  },
  {
    name: "Upper / Lower Circuit",
    link: "/screener/upper-circuit",
    icon: "gap",
    color: "warning",
  },
  {
    name: "Out / Under Performers",
    link: "screener/out-performers",
    icon: "market",
    color: "success",
  },
  {
    name: "Advance Decline Heat Map",
    link: "/advance-decline-ratio",
    icon: "chart",
    color: "info",
  },
  {
    name: "IPO",
    icon: "flag",
    link: "/ipo",
    color: "danger",
  },
];

function formatUpdatedAt(value) {
  if (!value) return FALLBACK_UPDATED_LABEL;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return FALLBACK_UPDATED_LABEL;
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

function formatCategory(item, sectionCategory) {
  const slug = item?.categorySlug || sectionCategory;
  if (!slug) return null;
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function newsHref(item, sectionCategory) {
  if (!item) return "/news";
  const category =
    item.categorySlug || sectionCategory || DEFAULT_NEWS_CATEGORY;
  if (item.slug) return `/news/${category}/${item.slug}`;
  return item.link || "/news";
}

function hasUsableBreadth(source) {
  if (!source) return false;
  const total =
    Number(source.advances ?? 0) +
    Number(source.declines ?? 0) +
    Number(source.unchanged ?? 0);
  return total > 0;
}

function getLatestDatedRow(payload) {
  const rows = Array.isArray(payload?.data) ? payload.data : payload;
  if (!Array.isArray(rows)) return null;
  return (
    rows.find((row) => row?.date && row.date !== "Month till date") ?? null
  );
}

function normalizeFiiDii(fiiDiiData) {
  const cash = getLatestDatedRow(fiiDiiData?.cash);
  const fno = getLatestDatedRow(fiiDiiData?.fno);
  if (!cash && !fno) return null;

  const fiiCash = cash ? Number(cash.fiiNet) : null;
  const diiCash = cash ? Number(cash.diiNet) : null;
  const fiiIdxFut = fno ? Number(fno.fiiIndexFutNet) : null;
  const fiiIdxOpt = fno ? Number(fno.fiiIndexOptNet) : null;
  const fiiStkFut = fno ? Number(fno.fiiStockFutNet) : null;
  const fiiStkOpt = fno ? Number(fno.fiiStockOptNet) : null;

  const net = (fiiCash ?? 0) + (diiCash ?? 0);
  const netDerivatives =
    (fiiIdxFut ?? 0) + (fiiIdxOpt ?? 0) + (fiiStkFut ?? 0) + (fiiStkOpt ?? 0);

  const rows = [
    { label: "FII Cash", value: fiiCash },
    { label: "DII Cash", value: diiCash },
    { label: "FII Idx Fut", value: fiiIdxFut },
    { label: "FII Idx Opt", value: fiiIdxOpt },
    { label: "FII Stk Fut", value: fiiStkFut },
    { label: "FII Stk Opt", value: fiiStkOpt },
  ]
    .filter((row) => Number.isFinite(row.value))
    .map((row) => ({ ...row, positive: row.value >= 0 }));

  return {
    date: cash?.date ?? fno?.date ?? null,
    net,
    netDerivatives,
    rows,
  };
}

function formatFiiDiiDate(dateValue) {
  if (!dateValue) {
    return { day: "--", month: "--", year: "----" };
  }

  const value = String(dateValue).trim().replace(/,/g, "");

  // YYYY-MM-DD (example: 2026-09-09)
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-");
    return {
      day,
      month: new Date(Number(year), Number(month) - 1, 1).toLocaleDateString(
        "en-US",
        { month: "short" },
      ),
      year,
    };
  }

  // DD-MM-YYYY (example: 09-09-2026)
  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
    const [day, month, year] = value.split("-");
    return {
      day,
      month: new Date(Number(year), Number(month) - 1, 1).toLocaleDateString(
        "en-US",
        { month: "short" },
      ),
      year,
    };
  }

  // DD/MM/YYYY (example: 09/09/2026)
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [day, month, year] = value.split("/");
    return {
      day,
      month: new Date(Number(year), Number(month) - 1, 1).toLocaleDateString(
        "en-US",
        { month: "short" },
      ),
      year,
    };
  }

  // DD-MMM-YYYY (example: 09-Sep-2026)
  const match = value.match(/^(\d{1,2})[-\s]([A-Za-z]+)[-\s](\d{4})$/);

  if (match) {
    const [, day, monthName, year] = match;
    const parsed = new Date(`${monthName} 1, ${year}`);

    if (!Number.isNaN(parsed.getTime())) {
      return {
        day: String(day).padStart(2, "0"),
        month: parsed.toLocaleDateString("en-US", {
          month: "short",
        }),
        year,
      };
    }
  }

  return { day: "--", month: "--", year: "----" };
}

function pick(...vals) {
  for (const v of vals) {
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return null;
}

function ipoSlug(companyName) {
  const base = String(companyName ?? "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/\b(limited|ltd|private|pvt)\b/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-+/g, "-");
  return `${base}-ipo`;
}

function formatIpoDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.valueOf())) {
    return typeof value === "string" ? value : null;
  }
  // Same style as the IPO pages: 3rd Nov, 2026
  const day = d.getDate();
  const lastTwo = day % 100;
  const suffix =
    lastTwo >= 11 && lastTwo <= 13
      ? "th"
      : { 1: "st", 2: "nd", 3: "rd" }[day % 10] || "th";
  return (
    <span className="text-nowrap">
      {day}
      <sup>{suffix}</sup> {ipoMonthFormatter.format(d)}, {d.getFullYear()}
    </span>
  );
}

function normalizeIpoRow(row) {
  const name =
    pick(
      row.lname,
      row.LNAME,
      row.Lname,
      row.co_name,
      row.Co_Name,
      row.company,
      row.CompanyLongName,
    ) || "";

  const price1 = pick(row.ISSUEPRICE, row.IssuePrice, row.issueprice);
  const price2 = pick(row.ISSUEPRI2, row.IssuePri2, row.issuepri2);
  const lotSize = pick(row.MinQty, row.MINQTY, row.MIN_APPLN, row.MULTIPLES);
  const minOfferPrice = price1 ?? price2;

  let offerPrice = null;
  if (price1 && price2) {
    offerPrice = `₹${price1} - ₹${price2}`;
  } else if (price1) {
    offerPrice = `₹${price1}`;
  }

  const sizeRaw = pick(row.IssueSize, row.ISSUE_SIZE, row.issueSize);
  const issueSize =
    sizeRaw == null || sizeRaw === ""
      ? null
      : `${String(sizeRaw).trim()}${/cr/i.test(String(sizeRaw)) ? "" : " Cr"}`;

  const openDate = formatIpoDate(
    pick(row.OPENDATE, row.OpenDate, row.open_date),
  );
  const closeDate = formatIpoDate(
    pick(row.CLOSDATE, row.CloseDate, row.close_date),
  );

  // Issue type comes from CMOTS as ISSUETYPE (e.g. "Book Building", "Book Building - SME")
  const methodRaw = String(
    pick(
      row.ISSUETYPE, // primary field used in Open IPOs page
      row.IssueType,
      row.issueType,
      row.ISSUE_TYPE,
      row.issueMethod,
      row.IssueMethod,
      row.method,
      row.Method,
      row.category,
      row.Category,
      row.type,
      row.Type,
    ) ?? "",
  ).trim();

  const methodLower = methodRaw.toLowerCase();

  const isBookBuilding = methodLower.includes("book building");
  const isSME =
    methodLower.includes("sme") ||
    methodLower.includes("emerge") ||
    Boolean(row.isSME ?? row.IsSME ?? row.sme ?? row.SME);

  let issueMethodLabel = methodRaw || null;
  if (isBookBuilding && isSME) {
    issueMethodLabel = "Book Building - SME";
  } else if (isBookBuilding) {
    issueMethodLabel = "Book Building";
  } else if (isSME) {
    issueMethodLabel = "SME";
  }

  return {
    name,
    isNew: true,
    offerPrice,
    minOfferPrice,
    lotSize,
    issueSize,
    openDate,
    closeDate,
    link: `/ipo/${ipoSlug(name)}`,
    issueMethod: issueMethodLabel,
    isBookBuilding,
    isSME,
  };
}

// Small reusable news list item used in the "Latest News" middle/right columns.
function NewsListItem({ item, sectionCategory }) {
  return (
    <PressableLink
      href={newsHref(item, sectionCategory)}
      className="d-flex gap-3 text-decoration-none text-body py-2 border-bottom"
    >
      {item.image ? (
        <Image
          src={item.image}
          alt={item.title}
          className="rounded-1 flex-shrink-0 object-fit-cover"
          width={72}
          height={52}
          sizes="72px"
        />
      ) : (
        <div
          className="rounded-1 flex-shrink-0 bg-body-secondary text-body-secondary d-flex align-items-center justify-content-center"
          style={{ width: 72, height: 52 }}
        >
          <i className="fa-regular fa-image" />
        </div>
      )}
      <div>
        <div className="fw-semibold lh-sm mb-1 small">{item.title}</div>
        <div className="text-success small">
          {formatCategory(item, sectionCategory)}
        </div>
      </div>
    </PressableLink>
  );
}

function MustReadMobileStory({ item, nearby }) {
  return (
    <article className="row g-3 align-items-start py-3 border-bottom">
      <div className="col-4">
        <PressableLink
          href={newsHref(item, MUST_READS_CATEGORY)}
          className="d-block text-decoration-none"
          aria-label={item.title}
        >
          <div className="ratio ratio-16x9 overflow-hidden bg-body">
            {item.image ? (
              <HomeSectionImage
                nearby={nearby}
                src={item.image}
                alt={item.title}
                className="w-100 h-100 object-fit-cover"
                fill
                sizes="33vw"
              />
            ) : (
              <div className="w-100 h-100 bg-body-secondary d-flex align-items-center justify-content-center">
                <i className="fa-regular fa-image text-secondary" />
              </div>
            )}
          </div>
        </PressableLink>
      </div>

      <div className="col">
        <PressableLink
          href={newsHref(item, MUST_READS_CATEGORY)}
          className="d-block text-decoration-none text-body"
        >
          <h3 className="fw-semibold fs-6 lh-sm mb-1 text-body">
            {item.title}
          </h3>
        </PressableLink>
      </div>
    </article>
  );
}

function formatCalendarKey(date, timeZone) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.valueOf())) return "";

  if (timeZone) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(d);
    const getPart = (type) => parts.find((part) => part.type === type)?.value;
    const year = getPart("year");
    const month = getPart("month");
    const day = getPart("day");

    if (year && month && day) return `${year}-${month}-${day}`;
  }

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// "Stock Split Or Consolidation of Shares" -> "Stock Split", to fit a badge.
function shortCalendarEventType(eventType) {
  return (
    String(eventType)
      .split(/\s+or\s+/i)[0]
      .trim() || eventType
  );
}

// Same colours as the event badges on /market-calendar.
function getCalendarEventBadgeClass(eventType) {
  const name = String(eventType).toLowerCase();
  if (name.includes("dividend"))
    return "text-success-emphasis bg-success-subtle";
  if (
    name.includes("agm") ||
    name.includes("egm") ||
    name.includes("meeting")
  ) {
    return "text-primary-emphasis bg-primary-subtle";
  }
  if (
    name.includes("bonus") ||
    name.includes("split") ||
    name.includes("rights")
  ) {
    return "text-info-emphasis bg-info-subtle";
  }
  if (name.includes("result"))
    return "text-warning-emphasis bg-secondary-subtle";
  return "text-secondary-emphasis bg-secondary-subtle";
}

function getMarketCalendarToday() {
  return formatCalendarKey(new Date(), "Asia/Kolkata");
}

function addDaysToCalendarDate(dateString, offset) {
  const safeDate = dateString ? new Date(`${dateString}T00:00:00`) : new Date();

  if (Number.isNaN(safeDate.valueOf())) {
    return formatCalendarKey(new Date());
  }

  const next = new Date(safeDate);
  next.setDate(next.getDate() + offset);
  return formatCalendarKey(next);
}

const CALENDAR_STRIP_DAYS = 5;

// Monday of the week holding `dateString`. On a weekend it is the coming
// Monday, since the calendar is mostly about upcoming events.
function getCalendarWeekStart(dateString) {
  const date = new Date(`${dateString}T00:00:00`);
  const day = Number.isNaN(date.valueOf()) ? 1 : date.getDay();
  const toMonday = day === 0 ? 1 : day === 6 ? 2 : 1 - day;
  return addDaysToCalendarDate(dateString, toMonday);
}

// Moves `count` weekdays (Mon-Fri) forward, or back when negative.
function addCalendarWeekdays(dateString, count) {
  let key = dateString;
  const step = count < 0 ? -1 : 1;
  for (let moved = 0; moved < Math.abs(count);) {
    key = addDaysToCalendarDate(key, step);
    const day = new Date(`${key}T00:00:00`).getDay();
    if (day !== 0 && day !== 6) moved += 1;
  }
  return key;
}

// The weekdays shown in the day picker, starting at `startDate`.
function getCalendarStripDays(startDate) {
  return Array.from({ length: CALENDAR_STRIP_DAYS }, (_, offset) => {
    const key = addCalendarWeekdays(startDate, offset);
    const value = new Date(`${key}T00:00:00`);
    return {
      key,
      weekday: weekdayFormatter.format(value),
      label: calendarLabelFormatter.format(value),
      day: value.getDate(),
    };
  });
}

function hasHomeSectionData(section, data) {
  switch (section) {
    case "market-live":
      return Boolean(data);
    case "market-action-tabs":
      return ["top-gainers", "52-week-high", "most-active-stocks"].every(
        (key) => data?.[key]?.length > 0,
      );
    case "gift-nifty":
      return Boolean(data);
    default:
      return Array.isArray(data) && data.length > 0;
  }
}

export function HomeDashboard({
  heading,
  pendingSections,
  marketIndexDefinitions = [],
  marketIndexQuotes: initialMarketIndexQuotes = [],
  marketIndexCharts = {},
  giftNiftyQuote: initialGiftNiftyQuote = null,
  giftNiftyAsOf = "",
  marketBreadthData: initialMarketBreadthData = null,
  getHomeMarketBreadthAction,
  marketNews: initialMarketNews = [],
  marketLive: initialMarketLive = null,
  mustReadsNews: initialMustReadsNews = [],
  marketActionTabData: initialMarketActionTabData = { nse: {}, bse: {} },
  fiiDiiData: initialFiiDiiData = null,
  openIpoRows: initialOpenIpoRows = [],
  weeklyOutlookSectors: initialWeeklyOutlookSectors = [],
  advanceDeclineData: initialAdvanceDeclineData = [],
  marketCalendarDate = "",
  marketCalendarLatest,
  getMarketCalendarLatestAction,
  getMarketActionDataAction,
  getMarketScanDataAction,
  getWeeklyOutlookSectorAction,
  getWeeklyOutlookSectorsAction,
  getHomeDashboardSectionAction,
  getHomeDashboardSectionsAction,
  // Passed down from the page's Server Component instead of being
  // imported from a standalone "home-actions.js" file.
}) {
  const [marketBreadthData, setMarketBreadthData] = useState(
    initialMarketBreadthData,
  );
  const [marketIndexQuotes, setMarketIndexQuotes] = useState(
    initialMarketIndexQuotes,
  );
  const [giftNiftyQuote, setGiftNiftyQuote] = useState(initialGiftNiftyQuote);
  // Which value the Today's IPO table shows on mobile (header tap cycles it)
  const [ipoMetricIndex, setIpoMetricIndex] = useState(0);
  const [loadedMarketIndexCharts, setLoadedMarketIndexCharts] =
    useState(marketIndexCharts);
  const [marketNews, setMarketNews] = useState(initialMarketNews);
  const [marketLive, setMarketLive] = useState(initialMarketLive);
  const hasInitialMarketNews = initialMarketNews.length > 0;
  const [marketNewsByCategory, setMarketNewsByCategory] = useState({});
  const [mustReadsNews, setMustReadsNews] = useState(initialMustReadsNews);
  const [mustReadsLoaded, setMustReadsLoaded] = useState(
    initialMustReadsNews.length > 0,
  );
  const [loadedNewsCategories, setLoadedNewsCategories] = useState(
    () =>
      new Set(initialMarketNews && initialMarketNews.length > 0 ? ["all"] : []),
  );
  const [loadingNewsCategory, setLoadingNewsCategory] = useState("");
  const [newsCategoryError, setNewsCategoryError] = useState("");
  const [newsCategoryErrors, setNewsCategoryErrors] = useState({});
  const [newsRetryCount, setNewsRetryCount] = useState(0);
  const [marketActionTabData, setMarketActionTabData] = useState(
    initialMarketActionTabData,
  );
  const [marketActionLoading, setMarketActionLoading] = useState({});
  const [fiiDiiData, setFiiDiiData] = useState(initialFiiDiiData);
  const [fiiDiiLoading, setFiiDiiLoading] = useState(
    !initialFiiDiiData && Boolean(getHomeDashboardSectionAction),
  );
  const fiiDiiLoadRef = useRef(false);
  const lastFiiDiiLoadAtRef = useRef(0);
  const [openIpoRows, setOpenIpoRows] = useState(initialOpenIpoRows);
  const [marketSummaryLoaded, setMarketSummaryLoaded] = useState(
    Boolean(initialMarketIndexQuotes.length),
  );
  const isDashboardMountedRef = useRef(false);
  const isNavigatingAwayRef = useRef(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    isDashboardMountedRef.current = true;
    isNavigatingAwayRef.current = false;
    setMounted(true);

    function onLinkClick(e) {
      const a = e.target?.closest?.("a");
      if (!a) return;
      const href = a.getAttribute("href");
      if (
        href &&
        href.startsWith("/") &&
        href !== "/" &&
        !href.startsWith("/#") &&
        !href.startsWith("javascript:")
      ) {
        // User clicked a navigation link to another page -> stop all home dashboard updates immediately!
        isNavigatingAwayRef.current = true;
      }
    }

    document.addEventListener("click", onLinkClick, { capture: true });

    return () => {
      isDashboardMountedRef.current = false;
      isNavigatingAwayRef.current = true;
      document.removeEventListener("click", onLinkClick, { capture: true });
    };
  }, []);

  const [weeklySectors, setWeeklySectors] = useState(
    initialWeeklyOutlookSectors,
  );
  const [weeklySectorStocks, setWeeklySectorStocks] = useState({});
  const [weeklySectorLoading, setWeeklySectorLoading] = useState({});
  const initialWeeklySectorsLoadRef = useRef(false);
  const weeklyOutlookRef = useRef(null);
  const [weeklySectorsFailed, setWeeklySectorsFailed] = useState(false);
  const fullWeeklySectorsLoadedRef = useRef(false);
  const fullWeeklySectorsLoadingRef = useRef(false);
  const [advanceDeclineData, setAdvanceDeclineData] = useState(
    initialAdvanceDeclineData,
  );
  const [advanceDeclineLoaded, setAdvanceDeclineLoaded] = useState(
    initialAdvanceDeclineData.length > 0 || !getHomeDashboardSectionAction,
  );

  const loadFiiDiiData = useCallback(async (force = false) => {
    if (!force && fiiDiiLoadRef.current) {
      return;
    }

    const now = Date.now();
    if (force && now - lastFiiDiiLoadAtRef.current < 1500) {
      return;
    }

    fiiDiiLoadRef.current = true;
    lastFiiDiiLoadAtRef.current = now;

    try {
      const [cashResponse, fnoResponse] = await Promise.all([
        fetch("/api/fii-dii?type=cash", { cache: "no-store" }),
        fetch("/api/fii-dii?type=fno", { cache: "no-store" }),
      ]);
      const [cashPayload, fnoPayload] = await Promise.all([
        cashResponse.ok ? cashResponse.json() : null,
        fnoResponse.ok ? fnoResponse.json() : null,
      ]);

      if (!isDashboardMountedRef.current || isNavigatingAwayRef.current) return;

      setFiiDiiData({
        cash: Array.isArray(cashPayload?.rows) ? cashPayload.rows : [],
        fno: Array.isArray(fnoPayload?.rows) ? fnoPayload.rows : [],
      });
    } catch (error) {
      logLoadError("Failed to load homepage FII/DII data:", error);
    } finally {
      if (isDashboardMountedRef.current) setFiiDiiLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getHomeDashboardSectionAction) return;
    let cancelled = false;
    const initialSections = [
      [
        "market-indices",
        (data) => {
          const wanted = new Set(
            marketIndexDefinitions.map((item) => item.coCode),
          );
          setMarketIndexQuotes(
            (Array.isArray(data) ? data : []).filter((item) =>
              wanted.has(item.coCode),
            ),
          );
          setMarketSummaryLoaded(true);
        },
      ],
      ["index-charts", setLoadedMarketIndexCharts],
      ["market-live", setMarketLive],
      ["gift-nifty", setGiftNiftyQuote],
      // The page sends the news with the HTML. Fetch it here only if it did not.
      ...(hasInitialMarketNews
        ? []
        : [
          [
            "market-news",
            (data) => {
              setMarketNews(Array.isArray(data) ? data : []);
              setLoadedNewsCategories((current) =>
                new Set(current).add("all"),
              );
            },
          ],
        ]),
      ["fii-dii", async () => loadFiiDiiData(false)],
      ["ipo", setOpenIpoRows],
      [
        "advance-decline",
        (data) => {
          setAdvanceDeclineData(Array.isArray(data) ? data : []);
          setAdvanceDeclineLoaded(true);
        },
      ],
      [
        "market-action-tabs",
        (data) =>
          setMarketActionTabData((current) => ({
            ...current,
            nse: { ...(current.nse || {}), ...(data || {}) },
          })),
      ],
      [
        "must-reads",
        (data) => {
          setMustReadsNews(data);
          setMustReadsLoaded(true);
        },
      ],
    ];
    // Batch independent server actions: Next.js may serialize separate action calls.
    // Keep the existing FII/DII browser requests independent.
    const initialData = {
      "market-indices": initialMarketIndexQuotes,
      "market-live": initialMarketLive,
      "gift-nifty": initialGiftNiftyQuote,
      ipo: initialOpenIpoRows,
      "must-reads": initialMustReadsNews,
      "market-action-tabs": initialMarketActionTabData?.nse,
    };
    const needed = initialSections.filter(
      ([section]) => !hasHomeSectionData(section, initialData[section]),
    );
    const missing = needed
      .map(([section]) => section)
      .filter(
        (section) => section !== "fii-dii" && !pendingSections?.[section],
      );
    const batch = missing.length
      ? getHomeDashboardSectionsAction?.(missing)
      : null;
    Promise.all(
      needed.map(async ([section, setData]) => {
        try {
          if (section === "fii-dii") {
            await setData();
            return;
          }
          let data;
          if (pendingSections?.[section]) {
            data = await pendingSections[section];
            if (cancelled || isNavigatingAwayRef.current) return;
            // Keep the existing single retry for empty or failed server data.
            if (!hasHomeSectionData(section, data)) {
              data = await getHomeDashboardSectionAction(section);
            }
          } else {
            data = batch
              ? (await batch)[section]
              : await getHomeDashboardSectionAction(section);
          }
          if (
            cancelled ||
            !isDashboardMountedRef.current ||
            isNavigatingAwayRef.current
          )
            return;
          if (data !== null) setData(data);
        } catch (error) {
          if (section === "advance-decline" && !cancelled) {
            setAdvanceDeclineLoaded(true);
          }
          logLoadError(`Failed to load homepage ${section}:`, error);
        }
      }),
    );
    return () => {
      cancelled = true;
    };
  }, [
    getHomeDashboardSectionAction,
    getHomeDashboardSectionsAction,
    pendingSections,
    marketIndexDefinitions,
    loadFiiDiiData,
    hasInitialMarketNews,
  ]);

  useEffect(() => {
    const categoriesToLoad = homeNewsCategories.filter(
      ({ slug }) => !loadedNewsCategories.has(slug),
    );
    if (categoriesToLoad.length === 0) return;

    const controller = new AbortController();
    setLoadingNewsCategory("home-categories");
    Promise.all(
      categoriesToLoad.map(async ({ slug }) => {
        try {
          const params = new URLSearchParams({ category: slug, per_page: "5" });
          const response = await fetch(`/api/news?${params}`, {
            signal: controller.signal,
          });
          if (!response.ok) {
            throw new Error(
              `News request failed with status ${response.status}`,
            );
          }
          const payload = await response.json();
          if (!Array.isArray(payload?.data)) {
            throw new Error("News response did not contain a data list");
          }
          setMarketNewsByCategory((current) => ({
            ...current,
            [slug]: payload.data.slice(0, 5).map((post) => ({
              ...post,
              categorySlug: slug,
            })),
          }));
          setLoadedNewsCategories((current) => new Set(current).add(slug));
          setNewsCategoryErrors((current) => ({ ...current, [slug]: "" }));
        } catch (error) {
          if (!controller.signal.aborted && !isNavigatingAwayRef.current) {
            logLoadError(`Failed to load homepage ${slug} news:`, error);
            setNewsCategoryErrors((current) => ({
              ...current,
              [slug]: `Unable to load ${slug} news.`,
            }));
          }
        }
      }),
    ).finally(() => {
      if (!controller.signal.aborted) setLoadingNewsCategory("");
    });

    return () => controller.abort();
  }, [newsRetryCount]);

  const stocks = [];

  const [activeNewsTab] = useState("all");

  // ---------- Latest News ----------
  const displayNews = useMemo(
    () => (Array.isArray(marketNews) ? marketNews : []).slice(0, 5),
    [marketNews],
  );
  const desktopNews = useMemo(
    () => (Array.isArray(marketNews) ? marketNews : []).slice(0, 7),
    [marketNews],
  );
  const heroNews = displayNews[0] ?? null;
  const gridNews = displayNews.slice(1);
  const desktopFeatureNews = desktopNews.slice(0, 2);
  const desktopSideNews = desktopNews.slice(2);
  const readsItems = Array.isArray(mustReadsNews) ? mustReadsNews : [];
  const [readsRef, showReadImages] = useHomeSectionImages();

  const openIpos = useMemo(
    () =>
      (Array.isArray(openIpoRows) ? openIpoRows : [])
        .map(normalizeIpoRow)
        .filter((ipo) => ipo.name),
    [openIpoRows],
  );

  const ipoBoardData = useMemo(
    () => ({
      "book-building": openIpos.filter(
        (ipo) => ipo.isBookBuilding && !ipo.isSME,
      ),
      "book-building-sme": openIpos.filter((ipo) => ipo.isSME),
    }),
    [openIpos],
  );

  const [ipoFilter, setIpoFilter] = useState("book-building");

  useEffect(() => {
    const currentList = ipoBoardData[ipoFilter] ?? [];
    if (currentList.length > 0) return;

    if (ipoBoardData["book-building-sme"]?.length > 0) {
      setIpoFilter("book-building-sme");
      return;
    }

    if (ipoBoardData["book-building"]?.length > 0) {
      setIpoFilter("book-building");
    }
  }, [ipoBoardData, ipoFilter]);

  const filteredOpenIpos = useMemo(() => {
    return ipoBoardData[ipoFilter] ?? [];
  }, [ipoBoardData, ipoFilter]);

  const ipoFilterOptions = [
    { key: "book-building", label: "Main Board" },
    { key: "book-building-sme", label: "SME" },
  ];

  const activeIpoFilterLabel =
    ipoFilterOptions.find((o) => o.key === ipoFilter)?.label ?? "Main Board";

  const hasVisibleIpos =
    (ipoBoardData["book-building"]?.length ?? 0) > 0 ||
    (ipoBoardData["book-building-sme"]?.length ?? 0) > 0;

  // ---------- Market Calendar ----------
  const defaultCalendarDate = marketCalendarDate || getMarketCalendarToday();
  const [selectedCalendarDate, setSelectedCalendarDate] =
    useState(defaultCalendarDate);
  const [latestCalendarEvents, setLatestCalendarEvents] = useState([]);
  const [calendarLoading, setCalendarLoading] = useState(true);
  const [calendarError, setCalendarError] = useState(false);
  // Counts date changes, so an older response never replaces a newer one.
  const calendarRequestRef = useRef(0);

  const applyCalendarResult = (result) => {
    setLatestCalendarEvents(Array.isArray(result?.data) ? result.data : []);
    setCalendarError(Boolean(result?.error));
    setCalendarLoading(false);
  };

  // Today's rows are fetched on the server while the page renders and arrive
  // as a promise, so the card needs no request of its own.
  useEffect(() => {
    if (!marketCalendarLatest) {
      setCalendarLoading(false);
      return;
    }
    let cancelled = false;
    Promise.resolve(marketCalendarLatest)
      .then((result) => {
        if (!cancelled && calendarRequestRef.current === 0) {
          applyCalendarResult(result);
        }
      })
      .catch(() => {
        if (!cancelled && calendarRequestRef.current === 0) {
          applyCalendarResult({ data: [], error: true });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [marketCalendarLatest]);

  const loadCalendarData = async (dateString) => {
    const nextDate = dateString || defaultCalendarDate;
    if (!nextDate || typeof getMarketCalendarLatestAction !== "function") {
      return;
    }

    const requestId = ++calendarRequestRef.current;
    setSelectedCalendarDate(nextDate);
    setCalendarLoading(true);
    try {
      const result = await getMarketCalendarLatestAction({ date: nextDate });
      if (requestId === calendarRequestRef.current) applyCalendarResult(result);
    } catch {
      if (requestId === calendarRequestRef.current) {
        applyCalendarResult({ data: [], error: true });
      }
    }
  };

  // Day picker: opens on this week's Mon-Fri. Picking the first or last day
  // slides the strip so that day sits in the middle (e.g. picking Fri 20
  // shows 18, 19, 20, 23, 24), letting people step into the next or
  // previous week.
  const [calendarStripStart, setCalendarStripStart] = useState(() =>
    getCalendarWeekStart(defaultCalendarDate),
  );
  const calendarWeekDays = useMemo(
    () => getCalendarStripDays(calendarStripStart),
    [calendarStripStart],
  );

  const handleCalendarDaySelect = (dateString) => {
    const position = calendarWeekDays.findIndex(
      (day) => day.key === dateString,
    );
    if (position === 0 || position === CALENDAR_STRIP_DAYS - 1) {
      setCalendarStripStart(
        addCalendarWeekdays(dateString, -Math.floor(CALENDAR_STRIP_DAYS / 2)),
      );
    }
    if (dateString === selectedCalendarDate) return;
    loadCalendarData(dateString);
  };

  // ---------- Weekly Outlook ----------
  const allSectorOutlooks = useMemo(
    () =>
      (Array.isArray(weeklySectors) ? weeklySectors : [])
        .map((group) => {
          const sectorCode = weeklySectorCode(group);
          const sector = weeklySectorName(group);
          const stocks = weeklySectorStocks[sectorCode] ?? group.stocks ?? [];

          return {
            sector,
            sectorCode,
            links: stocks.map((stock) => {
              const symbol = stock.symbol || stock.Symbol;
              const name =
                stock.lname ||
                stock.Lname ||
                stock.co_name ||
                stock.Co_Name ||
                symbol;
              return {
                symbol,
                label: `${name} Outlook for the Week (${WEEK_RANGE})`,
                href: `/weekly-outlook/${stockSlug(symbol)}`,
              };
            }),
          };
        })
        .filter((group) => group.sector && group.sectorCode),
    [weeklySectors, weeklySectorStocks],
  );

  const [selectedSectorNames, setSelectedSectorNames] = useState([]);
  const [sectorsPanelOpen, setSectorsPanelOpen] = useState(true);
  const [sectorSearch, setSectorSearch] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const loadWeeklyOutlookSector = useCallback(
    async (group) => {
      if (!getWeeklyOutlookSectorAction || !group?.sectorCode) return;

      const sectorCode = group.sectorCode;
      setWeeklySectorLoading((current) => ({
        ...current,
        [sectorCode]: true,
      }));

      try {
        const stocks = await getWeeklyOutlookSectorAction({ sectorCode });
        setWeeklySectorStocks((current) => ({
          ...current,
          [sectorCode]: Array.isArray(stocks) ? stocks : [],
        }));
      } catch (error) {
        logLoadError(`Failed to load weekly outlook ${group.sector}:`, error);
        setWeeklySectorStocks((current) => ({ ...current, [sectorCode]: [] }));
      } finally {
        setWeeklySectorLoading((current) => ({
          ...current,
          [sectorCode]: false,
        }));
      }
    },
    [getWeeklyOutlookSectorAction],
  );

  const loadAllWeeklySectors = useCallback(async () => {
    if (
      fullWeeklySectorsLoadedRef.current ||
      fullWeeklySectorsLoadingRef.current ||
      typeof getWeeklyOutlookSectorsAction !== "function"
    ) {
      return;
    }

    fullWeeklySectorsLoadingRef.current = true;
    setWeeklySectorsFailed(false);

    try {
      const sectors = await getWeeklyOutlookSectorsAction();
      if (!isDashboardMountedRef.current) return;
      if (!Array.isArray(sectors) || !sectors.length) {
        setWeeklySectorsFailed(true);
        return;
      }

      setWeeklySectors((current) => mergeWeeklySectors(current, sectors));
      fullWeeklySectorsLoadedRef.current = true;
    } catch (error) {
      if (isDashboardMountedRef.current) setWeeklySectorsFailed(true);
      logLoadError("Failed to load full weekly outlook sector list:", error);
    } finally {
      fullWeeklySectorsLoadingRef.current = false;
    }
  }, [getWeeklyOutlookSectorsAction]);

  useEffect(() => {
    if (initialWeeklySectorsLoadRef.current || allSectorOutlooks.length === 0) {
      return;
    }

    initialWeeklySectorsLoadRef.current = true;
    const initialSectors = allSectorOutlooks.slice(0, 3);
    setSelectedSectorNames(initialSectors.map((group) => group.sector));
    initialSectors
      .filter((group) => group.links.length === 0)
      .forEach(loadWeeklyOutlookSector);
  }, [allSectorOutlooks, loadWeeklyOutlookSector]);

  useEffect(() => {
    const section = weeklyOutlookRef.current;
    if (!section || fullWeeklySectorsLoadedRef.current) return;
    if (!("IntersectionObserver" in window)) {
      loadAllWeeklySectors();
      return;
    }
    // Loading the list also starts the first three sector stock requests.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        loadAllWeeklySectors();
      },
      { rootMargin: "1000px 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [loadAllWeeklySectors]);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileFiltersOpen]);

  const sectorOutlooks = useMemo(
    () =>
      allSectorOutlooks.filter((g) => selectedSectorNames.includes(g.sector)),
    [allSectorOutlooks, selectedSectorNames],
  );

  const filteredSectorsForPanel = useMemo(() => {
    const q = sectorSearch.trim().toLowerCase();
    if (!q) return allSectorOutlooks;
    return allSectorOutlooks.filter((g) => g.sector.toLowerCase().includes(q));
  }, [allSectorOutlooks, sectorSearch]);

  const handleSectorToggle = (group, checked) => {
    const sectorName = group.sector;

    if (checked) {
      loadWeeklyOutlookSector(group);
    }

    setSelectedSectorNames((prev) => {
      if (checked) {
        if (prev.includes(sectorName)) return prev;

        return prev.length >= 3
          ? [...prev.slice(1), sectorName]
          : [...prev, sectorName];
      }
      if (prev.length <= 1) return prev;
      return prev.filter((s) => s !== sectorName);
    });
  };

  const handleClearSectorFilters = () => {
    setSectorSearch("");
    const initialSectors = allSectorOutlooks.slice(0, 3);
    setSelectedSectorNames(initialSectors.map((group) => group.sector));
    initialSectors.forEach(loadWeeklyOutlookSector);
  };

  const handleSectorSearchChange = (event) => {
    setSectorSearch(event.target.value);
    loadAllWeeklySectors();
  };

  const sectorsFilterBody = (isMobile = false) => (
    <>
      <div className="p-2">
        <input
          type="search"
          className="form-control form-control-sm"
          placeholder="Search sectors"
          value={sectorSearch}
          onFocus={loadAllWeeklySectors}
          onChange={handleSectorSearchChange}
        />
      </div>

      {/* Desktop: fills the card's remaining height. Mobile: fixed max height */}
      <div
        className={`px-2 pb-2 overflow-y-auto thin-scrollbar ${isMobile ? "" : "flex-grow-1"
          }`}
        style={isMobile ? { maxHeight: 280 } : { minHeight: 0 }}
      >
        {filteredSectorsForPanel.length === 0 ? (
          <div className="text-secondary small py-3 text-center">
            No sectors found
          </div>
        ) : (
          filteredSectorsForPanel.map((group) => {
            const isChecked = selectedSectorNames.includes(group.sector);
            const sectorCode = weeklySectorCode(group);
            const sectorHref = `/weekly-outlook?sectorCode=${encodeURIComponent(
              sectorCode,
            )}&page=1`;

            return (
              <div
                key={group.sector}
                className={`d-flex align-items-center gap-2 py-1 px-1 rounded-2 small ${"text-body"}`}
              >
                <input
                  type="checkbox"
                  className="form-check-input m-0 flex-shrink-0"
                  checked={isChecked}
                  onChange={(e) => handleSectorToggle(group, e.target.checked)}
                />
                <Link
                  href={sectorHref}
                  prefetch={false}
                  aria-label={`View ${group.sector} weekly outlook`}
                  className={`text-decoration-none ${isMobile ? "text-body" : "text-body-emphasis"}`}
                >
                  {group.sector}
                </Link>
              </div>
            );
          })
        )}
      </div>

      <div className="border-top px-3 py-2 small text-secondary">
        {selectedSectorNames.length} of 3 selected
      </div>
    </>
  );

  // ---------- Market Breadth ----------
  const [breadthIndex, setBreadthIndex] = useState("NIFTY 50");
  const [breadthLoading, setBreadthLoading] = useState(false);
  const breadthRequestsRef = useRef(new Set());
  const selectedMarketBreadth = marketBreadthData?.[breadthIndex];
  const loadMarketBreadth = useCallback(
    async (index) => {
      if (!getHomeMarketBreadthAction || breadthRequestsRef.current.has(index))
        return;
      breadthRequestsRef.current.add(index);
      setBreadthLoading(true);
      try {
        const data = await getHomeMarketBreadthAction(index);
        if (isDashboardMountedRef.current && !isNavigatingAwayRef.current) {
          setMarketBreadthData((current) => ({
            ...(current || {}),
            [index]: data,
          }));
        }
      } catch (error) {
        logLoadError(`Failed to load ${index} market breadth:`, error);
      } finally {
        breadthRequestsRef.current.delete(index);
        if (isDashboardMountedRef.current) {
          setBreadthLoading(breadthRequestsRef.current.size > 0);
        }
      }
    },
    [getHomeMarketBreadthAction],
  );

  useEffect(() => {
    if (!selectedMarketBreadth) loadMarketBreadth(breadthIndex);
  }, [breadthIndex, selectedMarketBreadth, loadMarketBreadth]);

  const apiBreadth = (selectedMarketBreadth?.rows || []).reduce(
    (totals, stock) => {
      const change = Number(stock?.change ?? stock?.percent ?? 0);
      if (change > 0) totals.advances += 1;
      else if (change < 0) totals.declines += 1;
      else totals.unchanged += 1;
      return totals;
    },
    { advances: 0, declines: 0, unchanged: 0 },
  );
  const breadthSource = hasUsableBreadth(apiBreadth)
    ? apiBreadth
    : { advances: 0, declines: 0, unchanged: 0 };

  const breadth = [
    {
      label: "Advancing",
      value: breadthSource.advances ?? 0,
      color: "#16a34a",
    },
    {
      label: "Declining",
      value: breadthSource.declines ?? 0,
      color: "#e11d3c",
    },
    {
      label: "Flat",
      value: breadthSource.unchanged ?? 0,
      color: "var(--bs-secondary)",
    },
  ];

  const breadthTotal = breadth.reduce(
    (sum, b) => sum + Number(b.value || 0),
    0,
  );
  const breadthPercent = (value) =>
    breadthTotal ? (Number(value || 0) / breadthTotal) * 100 : 0;

  // Half-circle gauge: 0 = all declining (left), 1 = all advancing (right).
  const gaugeShare = breadthPercent(breadth[0].value) / 100;
  const gaugePoint = (t, r = 95) => {
    const angle = Math.PI * (1 - t);
    return [120 + r * Math.cos(angle), 132 - r * Math.sin(angle)];
  };
  const gaugeArc = (t0, t1) => {
    const [x0, y0] = gaugePoint(t0);
    const [x1, y1] = gaugePoint(t1);
    return `M${x0.toFixed(1)} ${y0.toFixed(1)} A95 95 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  };
  const gaugeKnob = gaugePoint(gaugeShare);

  const breadthUpdatedLabel = mounted
    ? formatUpdatedAt(new Date().toISOString())
    : FALLBACK_UPDATED_LABEL;

  // ---------- Market Action ----------
  const [marketActionExchange, setMarketActionExchange] = useState("nse");

  const loadMarketActionTab = useCallback(
    async (tab) => {
      if (!getMarketActionDataAction) return;

      setMarketActionLoading((current) => ({ ...current, [tab]: true }));
      try {
        const rows = await getMarketActionDataAction({
          tab,
          exchange: marketActionExchange,
        });
        if (!isDashboardMountedRef.current) return;
        setMarketActionTabData((current) => ({
          ...current,
          [marketActionExchange]: {
            ...(current[marketActionExchange] || {}),
            [tab]: Array.isArray(rows) ? rows : [],
          },
        }));
      } catch (error) {
        if (!isDashboardMountedRef.current) return;
        logLoadError(`Failed to load homepage ${tab}:`, error);
        setMarketActionTabData((current) => ({
          ...current,
          [marketActionExchange]: {
            ...(current[marketActionExchange] || {}),
            [tab]: [],
          },
        }));
      } finally {
        if (isDashboardMountedRef.current) {
          setMarketActionLoading((current) => ({ ...current, [tab]: false }));
        }
      }
    },
    [getMarketActionDataAction, marketActionExchange],
  );

  // ---------- Top Rating / Near 52 Week (market scans) ----------
  const [marketScanRows, setMarketScanRows] = useState({});
  const [marketScanLoading, setMarketScanLoading] = useState({});
  const marketScanRequestedRef = useRef(new Set());
  const marketScanSectionRef = useRef(null);

  const loadMarketScanTab = useCallback(
    async (key) => {
      const tab = marketScanTabs.find((item) => item.key === key);
      if (!tab || marketScanRequestedRef.current.has(key)) return;

      marketScanRequestedRef.current.add(key);
      setMarketScanLoading((current) => ({ ...current, [key]: true }));
      try {
        const rows = await getMarketScanDataAction?.(tab.params);
        if (!isDashboardMountedRef.current) return;
        const scanRows = Array.isArray(rows) ? rows : [];
        if (!scanRows.length) marketScanRequestedRef.current.delete(key);
        setMarketScanRows((current) => ({
          ...current,
          [key]: scanRows.map((row) => ({
            ...row,
            changePercent: row.percent,
          })),
        }));
      } catch (error) {
        marketScanRequestedRef.current.delete(key);
        logLoadError(`Failed to load homepage ${key} scan:`, error);
      } finally {
        if (isDashboardMountedRef.current) {
          setMarketScanLoading((current) => ({ ...current, [key]: false }));
        }
      }
    },
    [getMarketScanDataAction],
  );

  // Load the first tab of each table once the section is near the viewport.
  useEffect(() => {
    const element = marketScanSectionRef.current;
    if (!element) return undefined;

    const loadInitialScans = () =>
      marketScanTableGroups.forEach((group) =>
        loadMarketScanTab(group.tabs[0].key),
      );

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
  }, [loadMarketScanTab]);

  const activeTabData =
    marketActionTabData[marketActionExchange] || marketActionTabData.nse || {};

  const marketActionTabs = {
    "top-gainers": activeTabData["top-gainers"] || [],
    "top-losers": activeTabData["top-losers"] || [],
    "most-active-stocks": activeTabData["most-active-stocks"] || [],
    "52-week-high": activeTabData["52-week-high"] || [],
    "52-week-low": activeTabData["52-week-low"] || [],
  };

  // All market-mover data is precomputed for the tabbed tables.
  const allMoverRows = useMemo(
    () =>
      Object.fromEntries(
        moverTabs.map(([tabSlug]) => [
          tabSlug,
          (marketActionTabs[tabSlug] || []).map((row) => {
            const normalized = normalizeMoverRow(row);
            return { ...normalized, id: normalized.key || normalized.symbol };
          }),
        ]),
      ),
    [marketActionTabs],
  );

  const moverColumns = [
    {
      key: "symbol",
      cellTag: "th",
      title: <span className="text-body-emphasis">Company</span>,
      headerClassName: "text-start text-nowrap py-2 px-3",
      cellClassName: "py-3 px-3 text-nowrap",
      render: (stock) => (
        <PressableLink
          className="d-flex align-items-center gap-2 text-nowrap text-decoration-none screener-stock-link"
          href={`/share-price/${stockSlug(stock.symbol)}`}
        >
          <span className="d-flex flex-column w-100 overflow-hidden">
            <span
              className="fw-bold text-truncate primary-hover"
              style={{ maxWidth: "130px" }}
            >
              {stock.symbol}
            </span>
            <span
              className="text-muted text-truncate fw-normal"
              style={{ maxWidth: "120px" }}
            >
              <small>{stock.name}</small>
            </span>
          </span>
        </PressableLink>
      ),
    },
    ...[
      ["price", "CMP"],
      ["change", "Change"],
      ["changePercent", "Chg. %"],
      ["open", "Open"],
      ["high", "High"],
      ["low", "Low"],
      ["previousClose", "Prev. Close"],
      ["weekHigh", "52W High"],
      ["weekLow", "52W Low"],
    ].map(([key, label]) => ({
      key,
      title: label,
      headerClassName:
        "text-end text-nowrap py-2 px-3 text-body-emphasis fw-semibold",
      cellClassName: "py-2 px-3 text-end text-nowrap",
      render: (stock) => {
        if (key === "changePercent")
          return <MoverChangePercent value={stock[key]} />;
        if (key === "change") {
          return (
            <span
              className={`d-inline-flex align-items-end fw-normal ${Number(stock.change) < 0 ? "text-danger" : "text-success"
                }`}
            >
              {Number(stock.change) > 0 ? "+" : ""}
              {formatNumber(stock.change)}
            </span>
          );
        }
        return formatNumber(stock[key]);
      },
    })),
  ];

  // Spacing, headers and value styles match the screener page and the
  // Market Today tables: roomy company cell, tight value columns
  const moverHeaderClass =
    "text-end text-nowrap py-2 px-2 text-body-emphasis fw-normal";
  const moverCellClass = "py-2 px-2 text-end text-nowrap";
  const moverCompanyColumn = {
    key: "symbol",
    cellTag: "th",
    title: <span className="text-body-emphasis">Company</span>,
    headerClassName: "text-start text-nowrap py-2 px-3 align-bottom",
    cellClassName: "py-3 px-3 text-start text-nowrap",
    render: (stock) => (
      <PressableLink
        className="d-flex align-items-center gap-2 text-nowrap text-decoration-none screener-stock-link text-start"
        href={`/share-price/${stockSlug(stock.symbol)}`}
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
            <small>{stock.name || stock.symbol}</small>
          </span>
        </span>
      </PressableLink>
    ),
  };
  // Price with change and % below, spaced like the symbol and name
  const renderMoverPrice = (stock) => {
    const change = Number(stock.change);
    const changeColor =
      change < 0 ? "danger" : change > 0 ? "success" : "secondary";

    return (
      <span className="d-flex w-100 flex-column align-items-end">
        <span>{formatNumber(stock.price)}</span>
        <span className={`small text-${changeColor}`}>
          {formatNumber(stock.change)} ({formatNumber(stock.changePercent)}%)
        </span>
      </span>
    );
  };
  const renderMoverCmp = (stock) => (
    <span className="d-flex w-100 flex-column align-items-end">
      {formatNumber(stock.price)}
    </span>
  );

  // Top Rating / Near 52W grid. One table for all sizes: on mobile only the
  // company and the price column show (screener spacing, not the compact
  // table's tighter cells); the value columns show from md up.
  const moverColumnsCompact = [
    moverCompanyColumn,
    {
      key: "mobilePrice",
      title: <span className="fw-bold">CMP</span>,
      headerClassName: "d-md-none text-end text-nowrap py-2 px-3",
      cellClassName: "d-md-none py-2 px-3 text-end text-nowrap",
      render: renderMoverPrice,
    },
    ...[
      ["price", "CMP"],
      ["change", "Change"],
      ["changePercent", "Chg. %"],
    ].map(([key, label], index, list) => {
      const edge = index === list.length - 1 ? " pe-3" : "";

      return {
        key,
        title: label,
        headerClassName: `d-none d-md-table-cell ${moverHeaderClass}${edge}`,
        cellClassName: `d-none d-md-table-cell ${moverCellClass}${edge}`,
        render: (stock) => {
          if (key === "changePercent")
            return <MoverChangePercent value={stock[key]} />;
          if (key === "change") {
            return (
              <span
                className={`d-inline-flex align-items-end fw-normal ${Number(stock.change) < 0 ? "text-danger" : "text-success"
                  }`}
              >
                {Number(stock.change) > 0 ? "+" : ""}
                {formatNumber(stock.change)}
              </span>
            );
          }
          return formatNumber(stock[key]);
        },
      };
    }),
  ];

  // Top Rating / Near 52W table, laid out like Market Today's with a day range.
  const moverWatchlistColumn = {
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
  const moverColumnsScan = [
    moverCompanyColumn,
    {
      ...moverColumnsCompact[1],
      render: (stock) => (
        <span className="d-flex align-items-center justify-content-end gap-2">
          {renderMoverCmp(stock)}
          <span className="d-none">{moverWatchlistColumn.render(stock)}</span>
        </span>
      ),
    },
    // Chg. % is no longer the last column, so it drops the wider right edge
    ...moverColumnsCompact.slice(2).map((column) => ({
      ...column,
      headerClassName: column.headerClassName.replace(" pe-3", ""),
      cellClassName: column.cellClassName.replace(" pe-3", ""),
    })),
    {
      key: "dayRange",
      title: "Day range",
      headerClassName: `d-none d-md-table-cell ${moverHeaderClass}`,
      cellClassName: `d-none d-md-table-cell ${moverCellClass}`,
      render: (stock) => (
        <RangeCell low={stock.low} high={stock.high} current={stock.price} />
      ),
    },
    {
      key: "weekRange",
      title: "52W range",
      headerClassName: `d-none d-md-table-cell ${moverHeaderClass}`,
      cellClassName: `d-none d-md-table-cell ${moverCellClass}`,
      render: (stock) => (
        <RangeCell
          low={stock.weekLow}
          high={stock.weekHigh}
          current={stock.price}
          markerClass="bg-info"
        />
      ),
    },
    moverWatchlistColumn,
  ];
  // Keep the mobile Market Today table on the same tap-to-cycle metrics as
  // the full Market Today page: CMP, intraday range, and 52 week range.
  const moverMobileColumns = [
    moverCompanyColumn,
    {
      key: "mobilePrice",
      mobileTitle: "CMP",
      title: "CMP",
      render: (stock) => (
        <span className="d-flex align-items-center justify-content-end gap-2">
          {renderMoverPrice(stock)}
          <span className="d-none">{moverWatchlistColumn.render(stock)}</span>
        </span>
      ),
    },
    {
      ...moverColumnsScan.find((column) => column.key === "dayRange"),
      mobileTitle: "Day range",
      mobileWrap: true,
    },
    {
      ...moverColumnsScan.find((column) => column.key === "weekRange"),
      mobileTitle: "52W range",
      mobileWrap: true,
    },
  ];
  const ratingPillarLabels = {
    fundamental: [
      "Profitability",
      "Valuation",
      "Leverage & Liquidity",
      "Growth",
      "Earnings Quality",
      "Efficiency & Safety",
    ],
    technical: [
      "Trend Structure",
      "Momentum",
      "Volatility Profile",
      "Volume Confirmation",
      "Breakout Positioning",
      "Regime Check",
    ],
  };
  const ratingColumn = {
    key: "rating",
    title: "Final Rating",
    headerClassName: `d-none d-md-table-cell ${moverHeaderClass} align-top`,
    cellClassName: `d-none d-md-table-cell ${moverCellClass}`,
    render: (stock) => {
      const rating = Number(stock.rating);
      const ratingStatus =
        rating >= 8
          ? { label: "Excellent", className: "bg-success bg-opacity-10 text-success" }
          : rating >= 6
            ? { label: "Good", className: "bg-primary bg-opacity-10 text-primary" }
            : rating >= 4
              ? { label: "Average", className: "bg-warning bg-opacity-10 text-warning-emphasis" }
              : { label: "Poor", className: "bg-danger bg-opacity-10 text-danger" };

      return (
        <span
          className={`d-inline-flex flex-column align-items-center rounded px-2 py-1 fw-semibold ${ratingStatus.className}`}
          style={{
            minWidth: 50,
            textAlign: "center",
            lineHeight: 1.2,
          }}
        >
          {formatOverallRating(stock.rating)}
          <span className="small fw-normal">{ratingStatus.label}</span>
        </span>
      );
    },
  };
  const ratingCmpColumn = {
    key: "ratingCmp",
    title: "CMP",
    mobileTitle: "CMP",
    headerClassName: `${moverHeaderClass} align-top`,
    cellClassName: moverCellClass,
    render: renderMoverCmp,
  };
  const getMarketScanColumns = (tabKey) => {
    const labels = ratingPillarLabels[tabKey];
    if (!labels) return moverColumnsScan;

    const pillarColumns = labels.map((label, index) => ({
      key: `ratingPillar${index}`,
      mobileTitle: label,
      title: (
        <span
          className={`d-block d-none d-md-block ${[
            "Leverage & Liquidity",
            "Earnings Quality",
            "Efficiency & Safety",
            "Volume Confirmation",
            "Breakout Positioning",
          ].includes(label)
            ? "text-wrap"
            : "text-nowrap"
            }`}
          style={{ fontSize: "12px", lineHeight: 1.15 }}
        >
          {label === "Leverage & Liquidity" ? (
            <>
              Leverage &amp;
              <br />
              Liquidity
            </>
          ) : label === "Earnings Quality" ? (
            <>
              Earnings
              <br />
              Quality
            </>
          ) : label === "Efficiency & Safety" ? (
            <>
              Efficiency &amp;
              <br />
              Safety
            </>
          ) : label === "Volume Confirmation" ? (
            <>
              Volume
              <br />
              Confirmation
            </>
          ) : label === "Breakout Positioning" ? (
            <>
              Breakout
              <br />
              Positioning
            </>
          ) : (
            label
          )}
        </span>
      ),
      headerClassName: `d-none d-md-table-cell ${moverHeaderClass} lh-sm align-top px-1 px-md-2 text-end`,
      cellClassName: "d-table-cell py-3 px-1 px-md-2 text-end text-nowrap",
      render: (stock) => {
        const pillar = stock.ratingPillars?.[index];
        if (!pillar || !Number.isFinite(pillar.score)) return "—";
        const hasMax = Number.isFinite(pillar.max) && pillar.max > 0;
        const max = hasMax ? pillar.max : 1;
        const score = Math.max(0, Math.min(Number(pillar.score), max));
        const ratio = (score / max) * 100;
        const status =
          ratio >= 80
            ? { label: "Excellent", className: "text-success" }
            : ratio >= 60
              ? { label: "Good", className: "text-primary" }
              : ratio >= 40
                ? { label: "Average", className: "text-warning" }
                : { label: "Poor", className: "text-danger" };
        return (
          <span className="d-flex flex-column align-items-end">
            <span
              className="small fw-semibold text-body"
              style={{ fontSize: "12px", lineHeight: "1.25" }}
            >
              {formatRatingScore(score)}/{formatRatingScore(max)}
            </span>
            <span
              className={`small ${status.className}`}
              style={{ fontSize: "12px", lineHeight: "1.25", marginTop: "4px" }}
            >
              {status.label}
            </span>
          </span>
        );
      },
    }));

    // Keep CMP first, followed by the six breakdown fields and overall score.
    return [
      {
        ...moverColumnsScan[0],
        headerClassName: `d-none d-md-table-cell ${moverColumnsScan[0].headerClassName}`,
        cellClassName: `d-none d-md-table-cell ${moverColumnsScan[0].cellClassName}`,
      },
      {
        ...ratingCmpColumn,
        headerClassName: `d-none d-md-table-cell ${ratingCmpColumn.headerClassName}`,
        cellClassName: `d-none d-md-table-cell ${ratingCmpColumn.cellClassName}`,
      },
      ...pillarColumns,
      {
        ...ratingColumn,
        title: (
          <span className="d-block text-wrap lh-sm">
            {tabKey === "technical" ? "Technical" : "Fundamental"}
            <br />
            Rating
          </span>
        ),
        headerClassName: `d-none d-md-table-cell ${moverHeaderClass} align-top px-1 px-md-2 text-end`,
        cellClassName: `d-table-cell ${moverCellClass} px-1 px-md-2 text-end`,
      },
    ];
  };

  // Locked preview for Top Rating / Near 52W tables until the user signs in
  const moverColumnsScanLocked = lockedTableColumns(moverColumnsScan);

  // Today's IPO table, spaced like the screener and market tables. One table
  // for all sizes: on mobile the company and one value column show, and
  // tapping that column's header moves to the next value.
  const ipoValueColumns = [
    {
      key: "offerPrice",
      label: "Offer Price",
      render: (ipo) => ipo.offerPrice ?? "—",
    },
    {
      key: "minAmount",
      label: "Min. amount (₹)",
      render: (ipo) => {
        const price = Number(ipo.minOfferPrice);
        const lotSize = Number(ipo.lotSize);
        const amount =
          Number.isFinite(price) &&
            price > 0 &&
            Number.isFinite(lotSize) &&
            lotSize > 0
            ? `₹${investmentFormatter.format(price * lotSize)}`
            : "Not announced";
        return (
          <>
            <span>{amount}</span>
            <span className="small text-body-secondary d-block">
              Qty: {ipo.lotSize || "Not announced"}
            </span>
          </>
        );
      },
    },
    {
      key: "closeDate",
      label: "Close Date",
      render: (ipo) => ipo.closeDate ?? "—",
    },
    {
      key: "issueSize",
      label: "Issue Size (in Cr.)",
      render: (ipo) => ipo.issueSize ?? "—",
    },
  ];
  const ipoMobileMetric =
    ipoValueColumns[ipoMetricIndex % ipoValueColumns.length];
  const ipoColumns = [
    {
      key: "name",
      cellTag: "th",
      title: <span className="text-body-emphasis">Company</span>,
      headerClassName: "text-start text-nowrap py-2 px-3 align-bottom",
      cellClassName: "py-3 px-3 text-start text-nowrap fw-bold",
      // IPOs have no trading symbol until listing, so the name is shown in
      // capitals without "Ltd"/"Limited", like the symbols in the stock
      // tables. Cut at 120px; full name on hover.
      render: (ipo) => (
        <Link
          href={ipo.link}
          prefetch={false}
          className="d-block text-truncate text-uppercase text-decoration-none screener-stock-link primary-hover"
          style={{ maxWidth: "150px" }}
          title={ipo.name}
        >
          {String(ipo.name || "")
            .replace(/\s+(ltd\.?|limited)$/i, "")
            .trim()}
        </Link>
      ),
    },
    {
      key: "mobileMetric",
      title: (
        <button
          className="d-block w-100 bg-transparent border-0 p-0 text-end text-body-emphasis fw-bold"
          type="button"
          aria-label={`Showing ${ipoMobileMetric.label}. Click to show the next column.`}
          onClick={() => setIpoMetricIndex((index) => index + 1)}
        >
          <span className="me-1" aria-hidden="true">
            ‹›
          </span>
          {ipoMobileMetric.label}
        </button>
      ),
      headerClassName: "d-md-none text-end text-nowrap py-2 px-3",
      cellClassName: "d-md-none py-2 px-3 text-end text-nowrap",
      render: ipoMobileMetric.render,
    },
    ...ipoValueColumns.map(({ key, label, render }, index) => {
      const edge = index === ipoValueColumns.length - 1 ? " pe-3" : "";

      return {
        key,
        title: label,
        headerClassName: `d-none d-md-table-cell ${moverHeaderClass}${edge}`,
        cellClassName: `d-none d-md-table-cell ${moverCellClass}${edge}`,
        render,
      };
    }),
  ];

  const fiiDii = useMemo(() => normalizeFiiDii(fiiDiiData), [fiiDiiData]);
  const fiiRows = fiiDii?.rows ?? [];
  const fiiDiiDate = useMemo(
    () => formatFiiDiiDate(fiiDii?.date),
    [fiiDii?.date],
  );
  const fiiDiiCashRows = useMemo(
    () =>
      fiiDii?.rows?.filter((row) =>
        ["FII Cash", "DII Cash"].includes(row.label),
      ) ?? [],
    [fiiDii],
  );
  const fiiDiiCashScale = useMemo(
    () => Math.max(1, ...fiiDiiCashRows.map((row) => Math.abs(row.value))),
    [fiiDiiCashRows],
  );

  return (
    <main className="dashboard-main">
      {/* Page H1 for search engines and screen readers; not shown on screen */}
      {heading ? <h1 className="visually-hidden">{heading}</h1> : null}
      {/* ============================================================
          ROW 1 — Market Index Strip + Gift Nifty (full-width dark band)
      ============================================================ */}
      <section className="home-index-band">
        <div className="container-fluid px-2 px-xl-4 py-2">
          <HomeIndexStrip
            indexes={marketIndexDefinitions}
            quotes={marketIndexQuotes}
            oneDayCharts={loadedMarketIndexCharts}
            giftNifty={giftNiftyQuote}
            giftNiftyAsOf={giftNiftyAsOf}
          />
        </div>
      </section>

        <HomeAdBanner format="billboard" />

      <BootstrapPageShell>
        {/* ============================================================
            ROW 2 — News, IPO, Breadth (col-xl-9)  |  Sidebar (col-xl-3)
        ============================================================ */}
        <div className="row gx-3 align-items-start">
          {/* News */}
          <div className="col-12 col-xl-9">
            <div className="row gx-4 align-items-start">
              <div
                className={`col-12${marketLive?.isMarketOpen === false ? "" : " mt-4"}`}
                style={{ order: marketLive?.isMarketOpen === false ? -4 : 1 }}
              >
                <div className="d-lg-none">
                  <h2 className="fs-4 fw-semibold mb-2 pb-1 text-nowrap">
                    <PressableLink
                      href="/news"
                      className="text-decoration-none text-body-emphasis title-link"
                    >
                      Latest News{" "}
                      <i className="fa-solid fa-chevron-right ms-1 fa-xs text-muted" />
                    </PressableLink>
                  </h2>
                  {!loadedNewsCategories.has(activeNewsTab) ||
                    loadingNewsCategory === activeNewsTab ? (
                    <div
                      className="text-secondary small py-5 text-center"
                      role="status"
                    >
                      Loading latest news...
                    </div>
                  ) : activeNewsTab !== "all" && newsCategoryError ? (
                    <div className="text-secondary small py-4 text-center">
                      <p className="mb-2">{newsCategoryError}</p>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setNewsRetryCount((count) => count + 1)}
                      >
                        Retry
                      </button>
                    </div>
                  ) : !heroNews ? (
                    <div className="text-secondary small py-4 text-center">
                      No news available right now.
                    </div>
                  ) : (
                    <>
                      <PressableLink
                        href={newsHref(
                          heroNews,
                          activeNewsTab === "all" ? undefined : activeNewsTab,
                        )}
                        className="row g-3 align-items-start py-3 border-bottom text-decoration-none text-body"
                      >
                        <span className="col-4">
                          <span className="ratio ratio-16x9 d-block overflow-hidden rounded-2 bg-body-secondary">
                            {heroNews.image ? (
                              <NewsListPhoto
                                src={heroNews.image}
                                alt={heroNews.title}
                                sizes="33vw"
                              />
                            ) : null}
                          </span>
                        </span>
                        <span className="col">
                          <span className="d-block fw-semibold lh-sm">
                            {heroNews.title}
                          </span>
                        </span>
                      </PressableLink>
                      {gridNews.map((item, index) => (
                        <PressableLink
                          key={item.id ?? item.slug}
                          href={newsHref(
                            item,
                            activeNewsTab === "all" ? undefined : activeNewsTab,
                          )}
                          className={`row g-3 align-items-start py-3 text-decoration-none text-body${index === gridNews.length - 1 ? "" : " border-bottom"}`}
                        >
                          <span className="col-4">
                            <span className="ratio ratio-16x9 d-block overflow-hidden rounded-2 bg-body-secondary">
                              {item.image ? (
                                <NewsListPhoto
                                  src={item.image}
                                  alt={item.title}
                                  sizes="33vw"
                                />
                              ) : null}
                            </span>
                          </span>
                          <span className="col">
                            <span className="d-block fw-semibold lh-sm">
                              {item.title}
                            </span>
                          </span>
                        </PressableLink>
                      ))}
                      <div className="mt-3 text-center">
                        <PressableLink
                          href="/news"
                          className="text-primary text-decoration-none fw-semibold small"
                        >
                          View more news{" "}
                          <i className="fa-solid fa-chevron-right ms-1 small" />
                        </PressableLink>
                      </div>
                    </>
                  )}
                </div>

                <div className="d-none d-lg-block">
                  <h2 className="h4 fw-bold mb-3">
                    <PressableLink
                      href="/news"
                      className="text-decoration-none text-body-emphasis title-link"
                    >
                      Latest News{" "}
                      <i className="fa-solid fa-chevron-right ms-1 fa-xs text-muted" />
                    </PressableLink>
                  </h2>
                  {!loadedNewsCategories.has(activeNewsTab) ||
                    loadingNewsCategory === activeNewsTab ? (
                    <div
                      className="text-secondary small py-5 text-center"
                      role="status"
                    >
                      Loading latest news...
                    </div>
                  ) : activeNewsTab !== "all" && newsCategoryError ? (
                    <div className="text-secondary small py-4 text-center">
                      <p className="mb-2">{newsCategoryError}</p>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setNewsRetryCount((count) => count + 1)}
                      >
                        Retry
                      </button>
                    </div>
                  ) : !desktopNews.length ? (
                    <p className="text-secondary small py-4 mb-0">
                      No news available right now.
                    </p>
                  ) : (
                    <>
                      <div className="row g-3">
                        {desktopFeatureNews.map((item) => (
                          <article
                            key={item.id ?? item.slug}
                            className="col-xl d-flex flex-column"
                          >
                            <PressableLink
                              href={newsHref(
                                item,
                                activeNewsTab === "all"
                                  ? undefined
                                  : activeNewsTab,
                              )}
                              className="d-block text-decoration-none text-body"
                            >
                              <div className="ratio ratio-16x9 overflow-hidden rounded-2 bg-body-secondary">
                                {item.image ? (
                                  <HeroPhoto
                                    key={item.image}
                                    src={item.image}
                                    alt={item.title}
                                  />
                                ) : null}
                              </div>
                              <div className="pt-2">
                                <h3
                                  className="fs-5 fw-bold mb-2 text-body-emphasis title-link"
                                  style={{
                                    display: "-webkit-box",
                                    WebkitBoxOrient: "vertical",
                                    WebkitLineClamp: 2,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                  }}
                                >
                                  {item.title}
                                </h3>
                                {item.excerpt ? (
                                  <p
                                    className="small text-secondary mb-0"
                                    style={{
                                      display: "-webkit-box",
                                      WebkitLineClamp: 3,
                                      WebkitBoxOrient: "vertical",
                                      overflow: "hidden",
                                    }}
                                  >
                                    {item.excerpt}
                                  </p>
                                ) : null}
                              </div>
                            </PressableLink>
                            <div className="mt-auto pt-3">
                              <NewsRelatedStocks
                                post={item}
                                stockCardClassName="bg-primary bg-opacity-10 primary-hover"
                              />
                            </div>
                          </article>
                        ))}
                        <aside className="col-xl-5 border-start ps-xl-3 d-flex flex-column">
                          {desktopSideNews.map((item, index) => (
                            <PressableLink
                              key={item.id ?? item.slug}
                              href={newsHref(
                                item,
                                activeNewsTab === "all"
                                  ? undefined
                                  : activeNewsTab,
                              )}
                              className={`d-flex align-items-start gap-3 py-2 flex-grow-1 text-decoration-none text-body${index === desktopSideNews.length - 1 ? "" : " border-bottom"}`}
                            >
                              <span
                                className="position-relative flex-shrink-0 overflow-hidden rounded-2 bg-body-secondary"
                                style={{ width: 80, height: 46 }}
                              >
                                {item.image ? (
                                  <NewsListPhoto src={item.image} />
                                ) : null}
                              </span>
                              <span
                                className="fw-semibold lh-sm title-link"
                                style={{ minWidth: 0, flex: 1 }}
                              >
                                <span
                                  style={{
                                    display: "-webkit-box",
                                    WebkitBoxOrient: "vertical",
                                    WebkitLineClamp: 2,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                  }}
                                >
                                  {item.title}
                                </span>
                                <small className="d-block mt-1 text-secondary fw-normal">
                                  {formatCategory(
                                    item,
                                    activeNewsTab === "all"
                                      ? undefined
                                      : activeNewsTab,
                                  ) || "Latest"}
                                </small>
                              </span>
                            </PressableLink>
                          ))}
                        </aside>
                      </div>
                      <div className="mt-3 text-center">
                        <PressableLink
                          href="/news"
                          className="text-primary text-decoration-none fw-semibold small"
                        >
                          View more news{" "}
                          <i className="fa-solid fa-chevron-right ms-1 small" />
                        </PressableLink>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div
                className={`col-12${marketLive?.isMarketOpen === false ? " mt-4" : ""}`}
                style={{ order: marketLive?.isMarketOpen === false ? -3 : -1 }}
              >
                <div className="overflow-hidden d-flex flex-column">
                  {/* One card: Market Breadth on top, Market Action table below */}
                  <div className="rounded-3 border bg-body overflow-hidden">
                    {/* Body: gauge + counts on the left, sector tiles on the right */}
                    <div className="row g-0 flex-grow-1 border-bottom bg-body overflow-hidden mx-0">
                      {/* Market Breadth */}
                      <div className="col-12 col-lg-6 d-flex flex-column border-end p-3">
                        {/* Section title + exchange switch (the Market Breadth
                        "View More" link sits below the sector tiles) */}
                        <div className="d-flex align-items-center justify-content-between gap-2 flex-column flex-sm-row">
                          <h2 className="fs-4 fw-semibold mb-0 text-nowrap align-self-start">
                            <PressableLink
                              href="/market-today"
                              className="text-decoration-none text-body-emphasis title-link"
                            >
                              Market Today{" "}
                              <i className="fa-solid fa-chevron-right fa-xs text-muted" />
                            </PressableLink>
                          </h2>
                          <div
                            className="d-flex align-items-center gap-1 align-self-stretch align-self-sm-auto overflow-x-auto hide-scrollbar"
                            role="group"
                            aria-label="Market breadth index"
                          >
                            {[
                              { key: "NIFTY 50", label: "Nifty 50" },
                              { key: "BANKNIFTY", label: "Bank Nifty" },
                              { key: "SENSEX", label: "Sensex" },
                            ].map(({ key, label }) => {
                              const isActive = breadthIndex === key;

                              return (
                                <button
                                  key={key}
                                  type="button"
                                  aria-pressed={isActive}
                                  onClick={() => setBreadthIndex(key)}
                                  style={{
                                    fontSize: "12px",
                                    border: 0,
                                    borderRadius: "7px",
                                    padding: "6px 10px",
                                    whiteSpace: "nowrap",
                                  }}
                                  className={`btn btn-sm ${isActive ? "btn-primary text-white" : "text-secondary"}`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Gauge */}
                        <div className="row g-0 align-items-center flex-grow-1 pt-1 pb-0">
                          <div className="col-8 pe-2">
                            <div className="d-flex flex-column align-items-center">
                              <svg
                                viewBox="0 0 240 145"
                                className="w-100 d-block"
                                style={{ maxWidth: 300 }}
                                role="img"
                                aria-label={`Breadth gauge: ${(gaugeShare * 100).toFixed(1)}% of stocks are advancing`}
                              >
                                <path
                                  d={gaugeArc(0, 1)}
                                  fill="none"
                                  stroke="var(--bs-danger)"
                                  strokeWidth={16}
                                  strokeLinecap="round"
                                />
                                {/* Zone ticks at 40% and 60% */}
                                {[0.4, 0.6].map((t) => {
                                  const [x1, y1] = gaugePoint(t, 86);
                                  const [x2, y2] = gaugePoint(t, 104);
                                  return (
                                    <line
                                      key={t}
                                      x1={x1}
                                      y1={y1}
                                      x2={x2}
                                      y2={y2}
                                      stroke="var(--bs-body-bg)"
                                      strokeWidth={3}
                                    />
                                  );
                                })}
                                <path
                                  d={gaugeArc(0, Math.max(0.001, gaugeShare))}
                                  fill="none"
                                  stroke="var(--bs-success)"
                                  strokeWidth={16}
                                  strokeLinecap="round"
                                />
                                <circle
                                  cx={gaugeKnob[0].toFixed(1)}
                                  cy={gaugeKnob[1].toFixed(1)}
                                  r={10}
                                  fill="var(--bs-body-bg)"
                                  stroke="var(--bs-emphasis-color)"
                                  strokeWidth={4}
                                />
                                <text
                                  x="120"
                                  y="104"
                                  textAnchor="middle"
                                  fill="var(--bs-emphasis-color)"
                                  fontSize="30"
                                  fontWeight="600"
                                >
                                  {(gaugeShare * 100).toFixed(1)}%
                                </text>
                                <text
                                  x="120"
                                  y="124"
                                  textAnchor="middle"
                                  fill="var(--bs-secondary-color)"
                                  fontSize="12"
                                >
                                  advancing
                                </text>
                              </svg>
                            </div>
                          </div>
                          <div className="col-4 border-start ps-2">
                            <div className="d-flex flex-column gap-3">
                              <div>
                                <div className="small fw-semibold mb-1">
                                  Breadth gauge
                                </div>
                                <div className="fs-6 fw-semibold text-success lh-sm">
                                  {(gaugeShare * 100).toFixed(1)}%{" "}
                                  <span className="small fw-normal text-body">
                                    of stocks
                                  </span>
                                </div>
                                <div className="small text-body">
                                  are advancing
                                </div>
                              </div>
                              <div className="border-top pt-3">
                                <div className="d-flex align-items-center gap-2">
                                  <i
                                    className="fa-solid fa-chart-simple fs-5 text-secondary"
                                    aria-hidden="true"
                                  />
                                  <div>
                                    <div className="small fw-semibold">
                                      {breadthLoading && !selectedMarketBreadth
                                        ? "..."
                                        : formatBreadthCount(breadthTotal)}
                                    </div>
                                    <div className="small text-secondary">
                                      Stocks traded
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Advancing / Declining / Flat */}
                        <div className="row g-2 mt-auto pt-2">
                          {breadth.map((b) => (
                            <div key={b.label} className="col-4">
                              <div
                                className={`h-100 rounded-3 p-2 ${b.label === "Advancing" ? "bg-success bg-opacity-10" : b.label === "Declining" ? "bg-danger bg-opacity-10" : "bg-secondary bg-opacity-10"}`}
                              >
                                <div className="small text-secondary text-truncate">
                                  {b.label}
                                </div>
                                <div className="fw-semibold fs-5 text-body-emphasis mt-1">
                                  {breadthLoading && !selectedMarketBreadth
                                    ? "..."
                                    : formatBreadthCount(b.value)}
                                </div>
                                <div
                                  className={`fw-semibold ${b.label === "Advancing"
                                    ? "text-success"
                                    : b.label === "Declining"
                                      ? "text-danger"
                                      : "text-secondary"
                                    }`}
                                  style={{ fontSize: "12px" }}
                                >
                                  {breadthPercent(b.value).toFixed(1)}%
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Sector advance and decline rows */}
                      <div className="col-12 col-lg-6 d-flex flex-column p-3">
                        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                          <h2 className="h6 fw-bold mb-0">
                            Sectoral advance / decline
                          </h2>
                          <PressableLink
                            href="/advance-decline-ratio"
                            className="small fw-semibold text-primary text-decoration-none text-nowrap"
                          >
                            View more{" "}
                            <i
                              className="fa-solid fa-chevron-right ms-1"
                              aria-hidden="true"
                            />
                          </PressableLink>
                        </div>
                        <div className="small d-flex flex-column flex-grow-1">
                          {!advanceDeclineLoaded ? (
                            <div
                              className="placeholder-glow"
                              aria-label="Loading sector breadth"
                            >
                              {Array.from({ length: 6 }, (_, index) => (
                                <div key={index} className="py-2 border-bottom">
                                  <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="placeholder rounded col-3" />
                                    <span className="placeholder rounded col-2" />
                                  </div>
                                  <span
                                    className="placeholder rounded-pill w-100 d-block"
                                    style={{ height: 7 }}
                                  />
                                </div>
                              ))}
                            </div>
                          ) : !advanceDeclineData.length ? (
                            <div className="small text-secondary py-4 text-center">
                              Sector breadth is currently unavailable.
                            </div>
                          ) : (
                            [
                              { name: "Nifty IT", slug: "nifty-it" },
                              { name: "Nifty Pharma", slug: "nifty-pharma" },
                              { name: "Nifty Auto", slug: "nifty-auto" },
                              { name: "Nifty FMCG", slug: "nifty-fmcg" },
                              { name: "Nifty Realty", slug: "nifty-realty" },
                              { name: "Nifty Metal", slug: "nifty-metal" },
                            ]
                              .map((sector) => {
                                const data = advanceDeclineData.find(
                                  (item) => item?.name === sector.name,
                                );
                                const hasBreadth =
                                  Number.isFinite(data?.advances) &&
                                  Number.isFinite(data?.declines);
                                const total = hasBreadth
                                  ? data.advances + data.declines
                                  : 0;
                                const share = total
                                  ? (data.advances / total) * 100
                                  : null;

                                return { ...sector, data, share };
                              })
                              .filter(({ data, share }) => data && share !== null)
                              .sort((a, b) => (b.share ?? -1) - (a.share ?? -1))
                              .map(({ name, slug, data, share }, index) => (
                                <div
                                  key={name}
                                  className={`py-1 ${index < 5 ? "border-bottom" : ""}`}
                                >
                                  <div
                                    className="d-grid align-items-center gap-2 lh-sm"
                                    style={{
                                      gridTemplateColumns:
                                        "minmax(100px, 1fr) minmax(0, 2fr) 76px",
                                    }}
                                  >
                                    <span aria-hidden="true" />
                                    <div className="d-flex align-items-baseline justify-content-center gap-2">
                                      <span
                                        className="fw-bold text-success"
                                        style={{ fontSize: 14 }}
                                      >
                                        {share === null
                                          ? "—"
                                          : `${Math.round(share)}%`}
                                      </span>
                                      <span className="small text-secondary">
                                        Advancing
                                      </span>
                                    </div>
                                    <span aria-hidden="true" />
                                  </div>
                                  <div
                                    className="d-grid align-items-center gap-2"
                                    style={{
                                      gridTemplateColumns:
                                        "minmax(100px, 1fr) minmax(0, 2fr) 76px",
                                    }}
                                  >
                                    <PressableLink
                                      href={`/indices/${slug}`}
                                      className=" fw-semibold text-body text-decoration-none text-truncate primary-hover"
                                    >
                                      {name}
                                    </PressableLink>
                                    <div
                                      className="d-flex gap-1"
                                      style={{ height: 7 }}
                                      role="img"
                                      aria-label={`${name}: ${formatBreadthCount(data?.advances)} advancing, ${formatBreadthCount(data?.declines)} declining`}
                                    >
                                      <span
                                        className="bg-success rounded-pill"
                                        style={{ width: `${share ?? 0}%` }}
                                      />
                                      <span className="bg-danger rounded-pill flex-grow-1" />
                                    </div>
                                    <div className="d-flex align-items-center justify-content-end gap-2 small text-nowrap">
                                      <span className="text-success">
                                        &#9650;{" "}
                                        {formatBreadthCount(data?.advances)}
                                      </span>
                                      <span className="text-danger">
                                        &#9660;{" "}
                                        {formatBreadthCount(data?.declines)}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              ))
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Market Action: one tabbed table for all sizes, like Market Today */}
                    <section className="p-3 pb-0">
                      <MarketActionTabbedTable
                        group={marketActionMergedGroup}
                        tabVariant="underline"
                        showTitle={false}
                        columns={moverColumnsScan}
                        mobileColumns={moverMobileColumns}
                        rowsByTab={allMoverRows}
                        loadingTabs={marketActionLoading}
                        onTabChange={loadMarketActionTab}
                        tableStyle={{ width: "100%" }}
                      />
                    </section>
                  </div>
                </div>
              </div>

              <div
                className="col-12 mt-4 "
                style={{ order: marketLive?.isMarketOpen === false ? -2 : 2 }}
              >
                <HomeAdBanner format="wide" />
              </div>

              {/* Today's IPO, below Market Today */}
              {hasVisibleIpos && (
                <div
                  className="col-12 mt-4 overflow-hidden rounded-3 bg-body p-0 pb-0"
                  style={{ order: marketLive?.isMarketOpen === false ? -2 : 2 }}
                >
                  {/* Title, then underline tabs like the Stock Insights table */}
                  <div className="d-flex flex-column align-items-start gap-2">
                    <h2 className="fs-4 fw-semibold mb-1 mb-0 text-nowrap">
                      <Link
                        href="/ipo/open"
                        prefetch={false}
                        className="text-decoration-none text-body-emphasis title-link"
                      >
                        Today&apos;s IPO
                        <i className="fa-solid fa-chevron-right ms-2 fa-xs text-muted" />
                      </Link>
                    </h2>
                    <nav
                      className="nav d-flex flex-nowrap gap-3 gap-md-4 border-bottom w-100 overflow-x-auto"
                      role="tablist"
                      aria-label="IPO type"
                      style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                    >
                      {ipoFilterOptions.map((option) => {
                        const hasData =
                          (ipoBoardData[option.key]?.length ?? 0) > 0;
                        if (!hasData) return null;
                        const isActive = ipoFilter === option.key;
                        return (
                          <button
                            key={option.key}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setIpoFilter(option.key)}
                            style={{ fontSize: "15px" }}
                            className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 border-top-0 border-start-0 border-end-0 px-0 py-2 bg-transparent ${isActive
                              ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
                              : "text-body-secondary fw-normal"
                              }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </nav>
                  </div>

                  <div className="border-bottom">
                    {marketSummaryLoaded && (
                      <CommonTable
                        columns={ipoColumns}
                        compactMobile={false}
                        data={filteredOpenIpos.slice(0, 5).map((ipo) => ({
                          ...ipo,
                          id: ipo.link,
                        }))}
                        caption={`${activeIpoFilterLabel} IPOs`}
                        emptyTitle={`No ${activeIpoFilterLabel} IPOs available`}
                        emptyMessage="Please check again later."
                        tableClassName="small screener-stock-table mb-0"
                        containerClassName="border-0 bg-white"
                        scrollable={false}
                        pagination={false}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Top Rating Stocks + Near 52 Week High / Low */}
              {/* One tabbed table for all sizes, like Market Today */}
              <div
                className="col-12"
                ref={marketScanSectionRef}
                style={{ order: marketLive?.isMarketOpen === false ? -1 : 3 }}
              >
                <MarketActionTabbedTable
                  group={marketScanMergedGroup}
                  tabVariant="underline"
                  columns={moverColumnsScan}
                  columnsForTab={getMarketScanColumns}
                  mobileColumnsForTab={(tabKey) => {
                    if (ratingPillarLabels[tabKey]) {
                      return getMarketScanColumns(tabKey).map((column) =>
                        column.key.startsWith("ratingPillar")
                          ? { ...column, mobileWrap: true }
                          : column,
                      );
                    }

                    if (tabKey === "near52-high" || tabKey === "near52-low") {
                      const mobileCmp = {
                        ...moverColumnsScan[1],
                        mobileTitle: "CMP",
                        headerClassName:
                          moverColumnsScan[1].headerClassName.replace(
                            "d-md-none",
                            "",
                          ),
                      };
                      return [
                        moverCompanyColumn,
                        mobileCmp,
                        { ...moverColumnsScan[5], mobileWrap: true },
                        { ...moverColumnsScan[6], mobileWrap: true },
                      ];
                    }

                    return undefined;
                  }}
                  tableStyleForTab={() => ({
                    width: "100%",
                    minWidth: 0,
                  })}
                  scrollableForTab={() => false}
                  lockedColumns={moverColumnsScanLocked}
                  rowsByTab={marketScanRows}
                  loadingTabs={marketScanLoading}
                  onTabChange={loadMarketScanTab}
                  tableStyle={{ width: "100%" }}
                />
              </div>
            </div>
          </div>
          {/* Sidebar: FII/DII, Market Calendar, Tools & Screeners */}
          <StickySidebar
            as="aside"
            className="col-12 col-xl-3 mt-xl-0 mt-4 d-flex flex-column gap-4"
          >
            <Link
              href="/prediction"
              className="d-block rounded-3 border bg-body px-3 py-3 text-decoration-none"
              aria-label="Market Prediction for next trading session"
            >
              <h2 className="fs-6 fw-bold text-body-emphasis mb-2">
                Market Prediction{" "}
                <i className="fa-solid fa-chevron-right fa-xs text-muted" />
              </h2>
              <p className="small fw-semibold text-primary mb-0">
                Market Prediction for next trading session
              </p>
            </Link>
            <div>
              <DhanIndexActions />
            </div>
            {/* FII / DII */}
            {/* Reserve the six activity rows until both requests settle. */}
            {fiiDiiLoading && !fiiDii && (
              <div
                aria-hidden="true"
                style={{ height: "24.375rem" }}
              />
            )}
            {(fiiDii || initialFiiDiiData) && (
              <div>
                <div className="rounded-3 border p-3">
                  {fiiDii ? (
                    <>
                      {/* Header: calendar badge, title, View details */}
                      {/* <div className="d-flex align-items-center gap-3 mb-3">
                      <div
                        className="text-center border rounded-2 overflow-hidden flex-shrink-0"
                        style={{ width: 44 }}
                        aria-hidden="true"
                      >
                        <div className="bg-primary text-white fw-bold text-uppercase lh-sm small">
                          <small>{fiiDiiDate.month}</small>
                        </div>
                        <div className="fw-bold fs-5 lh-sm text-body-emphasis">
                          {fiiDiiDate.day}
                        </div>
                      </div>
                      <PressableLink
                        href="/fii-dii-data"
                        className="text-decoration-none text-body-emphasis"
                      >
                        <h2 className="fs-6 fw-bold text-body-emphasis mb-0 title-link text-nowrap">
                          FII / DII Activity
                          <i
                            className="fa-solid fa-chevron-right ms-2 fa-xs text-muted"
                            aria-hidden="true"
                          />
                        </h2>
                      </PressableLink>
                    </div> */}

                      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                        <PressableLink
                          href="/fii-dii-data"
                          className="text-decoration-none text-body"
                        >
                          <h3 className="fs-6 fw-bold mb-0 text-body-emphasis title-link">
                            FII DII (₹ Cr)
                            <i className="fa-solid fa-chevron-right ms-1 fa-xs text-muted" />
                          </h3>
                        </PressableLink>
                        <span className="small text-secondary text-nowrap">
                          {fiiDiiDate.day} {fiiDiiDate.month}, {fiiDiiDate.year}
                        </span>
                      </div>

                      <div className="d-flex flex-column gap-2">
                        {fiiDiiCashRows.map((row) => {
                          const barWidth =
                            (Math.abs(row.value) / fiiDiiCashScale) * 100;

                          return (
                            <div key={row.label}>
                              <div className="d-flex justify-content-between align-items-center small fw-semibold mb-1">
                                <span>
                                  {row.label === "FII Cash" ? "FII" : "DII"}
                                </span>
                                <span
                                  className={
                                    row.value < 0
                                      ? "text-danger"
                                      : "text-success"
                                  }
                                >
                                  {formatNumber(row.value)}
                                </span>
                              </div>
                              <div
                                className="progress"
                                style={{ height: 8 }}
                                aria-hidden="true"
                              >
                                <div
                                  className={`progress-bar ${row.value < 0 ? "bg-danger" : "bg-success"}`}
                                  style={{ width: `${barWidth}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* FII / DII details */}
                      {/* <div className={`small${fiiRows.length ? " mt-3" : ""}`}>
                      {fiiRows.map((row) => (
                        <div
                          key={row.label}
                          className="d-flex justify-content-between align-items-center py-2"
                        >
                          <span className="text-body-secondary">
                            {row.label}
                          </span>
                          <span
                            className={`fw-semibold ${
                              row.positive ? "text-success" : "text-danger"
                            }`}
                          >
                            {formatNumber(row.value)}
                          </span>
                        </div>
                      ))}
                    </div> */}
                    </>
                  ) : (
                    <div className="text-secondary small py-3 text-center">
                      FII/DII data is temporarily unavailable.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Ask The Analyst card: hidden for now
            <PressableLink
              href="/ask-the-analyst"
              aria-label="Ask The Analyst: ask about any stock and get instant answers"
              className="rounded-3 border bg-black text-white p-3 text-decoration-none d-block"
            >
              // Title
              <span className="d-flex align-items-center gap-2 mb-2">
                <img
                  src="/images/home/EP.svg"
                  alt=""
                  width={36}
                  height={36}
                  className="flex-shrink-0"
                  aria-hidden="true"
                />
                <span className="fw-bold text-white">Ask The Analyst</span>
              </span>

              // Description
              <small className="d-block text-white-50 mb-2">
                Ask about any stock &amp; get instant answers from our analysts.
              </small>

              // Bottom row: call to action on the left, illustration on the right
              <span className="d-flex align-items-center justify-content-between gap-2">
                // A span, not a button: the whole card is already the link
                <span className="btn btn-primary btn-sm fw-semibold rounded-3 px-3 d-inline-flex align-items-center gap-2 flex-shrink-0">
                  Ask Now
                  <i
                    className="fa-solid fa-chevron-right fa-xs"
                    aria-hidden="true"
                  />
                </span>
                <Image
                  src="/images/ask-the-analyst/ask1.webp"
                  alt=""
                  className="object-fit-contain flex-shrink-0"
                  width={88}
                  height={44}
                  sizes="88px"
                />
              </span>
            </PressableLink>
            */}

            {/* Market Calendar */}
            <div>
              <div className="rounded-3 p-3 border">
                {/* Header: title (links to the full calendar) and month */}

                <div className="d-flex align-items-center justify-content-between gap-2 mb-2 pb-1">
                  <PressableLink
                    href="/market-calendar"
                    className="text-decoration-none text-body-emphasis"
                  >
                    <h2 className="fs-6 fw-bold text-body-emphasis mb-0 title-link text-nowrap">
                      Market Calendar
                      <i className="fa-solid fa-chevron-right ms-2 fa-xs text-muted" />
                    </h2>
                  </PressableLink>
                  <span className="small text-secondary text-nowrap">
                    {calendarMonthFormatter.format(
                      new Date(`${selectedCalendarDate}T00:00:00`),
                    )}
                  </span>
                </div>

                {/* Mon-Fri day picker */}
                <div
                  className="d-flex gap-2 mb-3"
                  role="group"
                  aria-label="Pick a day"
                >
                  {calendarWeekDays.map(({ key, weekday, day, label }) => {
                    const isSelected = key === selectedCalendarDate;
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`btn flex-fill d-flex flex-column align-items-center rounded-3 px-0 py-2 lh-sm ${isSelected ? "btn-primary" : "border text-body"
                          }`}
                        aria-pressed={isSelected}
                        aria-label={label}
                        onClick={() => handleCalendarDaySelect(key)}
                      >
                        <small style={{ fontSize: 12 }}>{weekday}</small>
                        <span className="fs-5 fw-bold">{day}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Events for the selected day */}
                {calendarLoading ? (
                  <div
                    className="small text-secondary text-center py-3"
                    style={{ minHeight: "11.5625rem" }} // Five calendar rows
                  >
                    Loading events...
                  </div>
                ) : latestCalendarEvents.length === 0 ? (
                  <div className="small text-secondary text-center py-3">
                    {calendarError
                      ? "Unable to load market events. Please try again."
                      : "No events for this date."}
                  </div>
                ) : (
                  <ul className="list-unstyled mb-0">
                    {latestCalendarEvents.map(
                      ({ id, company, symbol, type: eventType }, index) => (
                        <li
                          key={`${eventType}:${id ?? index}`}
                          className="d-flex align-items-center justify-content-between gap-2 py-2"
                        >
                          <Link
                            href={`/share-price/${stockSlug(symbol || company)}`}
                            prefetch={false}
                            className="small text-decoration-none text-body-emphasis text-truncate primary-hover"
                            style={{ minWidth: 0 }}
                            title={company}
                          >
                            {company}
                          </Link>
                          {eventType ? (
                            <span
                              className={`badge rounded-2 fw-normal text-truncate flex-shrink-0 ${getCalendarEventBadgeClass(eventType)}`}
                              style={{ maxWidth: "45%" }}
                              title={eventType}
                            >
                              {shortCalendarEventType(eventType)}
                            </span>
                          ) : null}
                        </li>
                      ),
                    )}
                  </ul>
                )}

                {/* View details: same page as the title link */}
                <div className="border-top mt-2 text-center">
                  <PressableLink
                    href="/market-calendar"
                    className="text-primary text-decoration-none fw-semibold small"
                  >
                    View details
                    <i className="fa-solid fa-chevron-right ms-1 small" />
                  </PressableLink>
                </div>
              </div>
            </div>

            <HomeAdBanner format="rectangle" />

            <div>
              <HomePortfolioPromo initialIndex={1} />
            </div>

            {/* Tools & Screeners: in the sidebar, below Market Calendar */}
            <section className="col-12">
              <div className="border p-3 rounded-3">
                <div className="h-100 d-flex flex-column">
                  {/* HEADER */}
                  <div className="d-flex align-items-center justify-content-between mb-2 pb-1">
                    <PressableLink
                      href="/screener/top-gainers"
                      className="text-decoration-none text-body"
                    >
                      <h2 className="fs-6 fw-semibold mb-0 text-body-emphasis title-link">
                        Tools & Screeners
                        <i className="fa-solid fa-chevron-right ms-2 fa-xs text-muted" />
                      </h2>
                    </PressableLink>

                    {/* Desktop */}
                    {/* <Link
                    href="/tools"
                    className="d-none d-md-inline text-decoration-none text-primary small fw-semibold"
                  >
                    Explore All Tools
                  </Link> */}
                  </div>

                  {/* ================= DESKTOP ================= */}
                  <div className="row row-cols-5 row-cols-xl-2 g-0 d-none d-md-flex">
                    {screenerPills.map((pill) => (
                      <div className="col" key={pill.name}>
                        <PressableLink
                          href={pill.link}
                          className="d-flex flex-column align-items-center justify-content-center text-center text-decoration-none text-body py-2"
                          style={{ minHeight: "85px" }}
                        >
                          <span
                            className={`d-flex align-items-center justify-content-center mb-2 ${pill.color === "warning"
                              ? "text-warning"
                              : "text-primary"
                              }`}
                            style={{
                              width: "24px",
                              height: "24px",
                              fontSize: "18px",
                            }}
                          >
                            <ScreenerIcon name={pill.icon} size={24} />
                          </span>

                          <span
                            className="fw-semibold text-body-emphasis lh-sm"
                            style={{
                              fontSize: "12px",
                            }}
                          >
                            {pill.name}
                          </span>
                        </PressableLink>
                      </div>
                    ))}
                  </div>

                  {/* ================= MOBILE ================= */}
                  {/* Wrapping pill chips: small icon + name */}
                  <div className="d-flex flex-wrap gap-2 d-md-none">
                    {screenerPills.map((pill) => (
                      <PressableLink
                        key={pill.name}
                        href={pill.link}
                        className="d-inline-flex align-items-center gap-2 rounded-3 bg-body text-decoration-none text-body px-2 py-1"
                        style={{ minHeight: "36px" }}
                      >
                        <span
                          className={`d-inline-flex align-items-center justify-content-center flex-shrink-0 ${pill.color === "warning"
                            ? "text-warning"
                            : "text-primary"
                            }`}
                          style={{
                            width: "22px",
                            height: "22px",
                            fontSize: "16px",
                          }}
                        >
                          <ScreenerIcon name={pill.icon} size={22} />
                        </span>

                        <span
                          className="text-body-emphasis text-nowrap"
                          style={{ fontSize: "13px" }}
                        >
                          {pill.name}
                        </span>
                      </PressableLink>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </StickySidebar>
        </div>

        {/* ========== CATEGORY NEWS ========== */}
        <div className="row mt-4">
          <section className="col-12" aria-labelledby="category-news-heading">
            <div className="row g-3 g-xl-4">
              {homeNewsCategories.map(({ name, slug }) => {
                const items = (marketNewsByCategory[slug] ?? []).slice(0, 5);
                const isLoading =
                  !loadedNewsCategories.has(slug) &&
                  loadingNewsCategory === "home-categories";

                return (
                  <section
                    key={slug}
                    className="col-12 col-xl-3"
                    aria-labelledby={`home-news-${slug}`}
                  >
                    <div className="h-100">
                      <h3
                        id={`home-news-${slug}`}
                        className="fs-5 fw-semibold mb-2 pb-2 border-bottom"
                      >
                        <PressableLink
                          href={`/news/${slug}`}
                          className="text-decoration-none text-body-emphasis title-link"
                        >
                          {name}
                          <i className="fa-solid fa-chevron-right ms-1 fa-xs text-muted" />
                        </PressableLink>
                      </h3>
                      {isLoading ? (
                        <div
                          className="text-secondary small py-4 text-center"
                          role="status"
                        >
                          <span
                            className="spinner-border spinner-border-sm text-primary me-2"
                            aria-hidden="true"
                          />
                          Loading news…
                        </div>
                      ) : newsCategoryErrors[slug] ? (
                        <div className="text-secondary small py-3 text-center">
                          <p className="mb-2">{newsCategoryErrors[slug]}</p>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() =>
                              setNewsRetryCount((count) => count + 1)
                            }
                          >
                            Retry
                          </button>
                        </div>
                      ) : items.length === 0 ? (
                        <p className="text-secondary small py-3 mb-0 text-center">
                          No news available right now.
                        </p>
                      ) : (
                        <div className="d-flex flex-column">
                          {items.map((item, index) => (
                            <article
                              key={item.id ?? item.slug ?? `${slug}-${index}`}
                              className={`py-3 py-md-2${index < items.length - 1 ? " border-bottom" : ""}`}
                            >
                              <div className="d-md-none">
                                <PressableLink
                                  href={newsHref(item, slug)}
                                  className="row g-3 align-items-start text-decoration-none text-body"
                                >
                                  <div className="col-4">
                                    <div className="ratio ratio-16x9 overflow-hidden rounded-2 bg-body-secondary">
                                      {item.image ? (
                                        <Image
                                          src={item.image}
                                          alt={item.title}
                                          fill
                                          className="w-100 h-100 object-fit-cover"
                                          sizes="33vw"
                                        />
                                      ) : (
                                        <div className="w-100 h-100 d-flex align-items-center justify-content-center">
                                          <i className="fa-regular fa-image text-secondary" />
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  <div className="col">
                                    <h3 className="fw-semibold fs-6 lh-sm mb-1 title-link">
                                      {item.title}
                                    </h3>
                                  </div>
                                </PressableLink>
                              </div>
                              <div className="d-none d-md-block">
                                <PressableLink
                                  href={newsHref(item, slug)}
                                  className="d-flex align-items-center gap-2 text-decoration-none text-body"
                                >
                                  <div
                                    className="flex-shrink-0 overflow-hidden rounded-1 bg-body-secondary"
                                    style={{ width: "64px", height: "48px" }}
                                  >
                                    {item.image ? (
                                      <Image
                                        src={item.image}
                                        alt={item.title}
                                        width={64}
                                        height={48}
                                        className="w-100 h-100 object-fit-cover"
                                        sizes="64px"
                                      />
                                    ) : (
                                      <div className="w-100 h-100 d-flex align-items-center justify-content-center">
                                        <i className="fa-regular fa-image text-secondary" />
                                      </div>
                                    )}
                                  </div>
                                  <span className="small fw-semibold lh-sm title-link">
                                    {item.title}
                                  </span>
                                </PressableLink>
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                      {!isLoading &&
                        !newsCategoryErrors[slug] &&
                        items.length > 0 && (
                          <div className="mt-2 pt-1 text-center">
                            <PressableLink
                              href={`/news/${slug}`}
                              className="text-primary text-decoration-none fw-semibold small"
                            >
                              View more
                              <i className="fa-solid fa-chevron-right ms-1 small" />
                            </PressableLink>
                          </div>
                        )}
                    </div>
                  </section>
                );
              })}
            </div>
          </section>
        </div>

        {/* ========== WEEKLY OUTLOOK ========== */}
        <div className="mt-4 ">
          <HomeAdBanner format="leaderboard" />
        </div>
        <div className="row mt-4">
          <section className="col-12" ref={weeklyOutlookRef}>
            <div className="rounded-3">
              <div className="d-flex align-items-center justify-content-between gap-2 mb-2 pb-1">
                <PressableLink
                  href="/weekly-outlook"
                  className="text-decoration-none text-body-emphasis"
                >
                  <h2 className="fs-4 fw-semibold mb-0 d-inline title-link">
                    Weekly Outlook{" "}
                    <i className="fa-solid fa-chevron-right fa-xs text-muted" />
                  </h2>
                </PressableLink>

                {allSectorOutlooks.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm rounded-3 d-md-none ms-auto d-inline-flex align-items-center justify-content-center"
                    onClick={() => {
                      loadAllWeeklySectors();
                      setMobileFiltersOpen(true);
                    }}
                    aria-label="Open sector filters"
                    aria-haspopup="dialog"
                    aria-expanded={mobileFiltersOpen}
                  >
                    <i className="fa-solid fa-sliders" />
                  </button>
                )}
              </div>

              {allSectorOutlooks.length === 0 ? (
                <div
                  className="text-secondary text-center py-4"
                  style={{ minHeight: 360 }}
                >
                  {weeklySectorsFailed ? (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={loadAllWeeklySectors}
                    >
                      Retry loading sectors
                    </button>
                  ) : (
                    <span role="status">Loading sectors…</span>
                  )}
                </div>
              ) : (
                <div className="row g-4">
                  {/* Desktop Sector Filter */}
                  <div className="d-none d-md-block col-md-3">
                    {/* The card is pinned to this box, so it matches the height
                    of the outlook columns instead of setting it */}
                    <div
                      className="position-relative h-100"
                      style={{ minHeight: 360 }}
                    >
                      <div
                        className={`border rounded-3 overflow-hidden d-flex flex-column ${sectorsPanelOpen
                          ? "position-absolute top-0 start-0 w-100 h-100"
                          : ""
                          }`}
                      >
                        <button
                          type="button"
                          className="w-100 d-flex align-items-center justify-content-between bg-transparent px-3 py-2 border-0 fw-semibold"
                          onClick={() => {
                            if (!sectorsPanelOpen) loadAllWeeklySectors();
                            setSectorsPanelOpen((prev) => !prev);
                          }}
                        >
                          <span>Sectors</span>

                          <i
                            className={`fa-solid fa-chevron-${sectorsPanelOpen ? "up" : "down"
                              } text-secondary small`}
                          />
                        </button>

                        {sectorsPanelOpen && (
                          <div
                            className="border-top d-flex flex-column flex-grow-1"
                            style={{ minHeight: 0 }}
                          >
                            {sectorsFilterBody()}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Mobile Filter Offcanvas */}
                  {/* Mobile Filter Offcanvas */}
                  {mobileFiltersOpen && (
                    <div
                      className="position-fixed top-0 start-0 w-100 h-100 d-md-none"
                      style={{
                        zIndex: 1050,
                        backgroundColor: "rgba(0, 0, 0, 0.45)",
                      }}
                      role="presentation"
                      onClick={() => setMobileFiltersOpen(false)}
                    >
                      <div
                        className="position-absolute top-0 end-0 h-100 overflow-y-auto border-start"
                        style={{
                          width: "min(380px, 92vw)",
                          backgroundColor: "var(--bs-body-bg)",
                          color: "var(--bs-body-color)",
                          boxShadow: "-8px 0 30px rgba(0, 0, 0, 0.12)",
                        }}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Sector filters"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {/* Header */}
                        <div className="d-flex align-items-center justify-content-between border-bottom p-3">
                          <span className="fw-bold text-uppercase small text-body-emphasis">
                            Filters
                          </span>

                          <div className="d-flex align-items-center gap-3">
                            <button
                              type="button"
                              className="btn btn-link btn-sm p-0 text-primary text-decoration-none text-uppercase fw-semibold small"
                              onClick={handleClearSectorFilters}
                            >
                              Clear All
                            </button>

                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center justify-content-center"
                              style={{ width: 36, height: 36 }}
                              aria-label="Close filters"
                              onClick={() => setMobileFiltersOpen(false)}
                            >
                              <i
                                className="fa-solid fa-xmark"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </div>

                        {/* Sectors */}
                        <div className="border-bottom">
                          <button
                            type="button"
                            className="w-100 d-flex align-items-center justify-content-between px-3 py-2 border-0 bg-body text-body fw-semibold"
                            onClick={() => {
                              if (!sectorsPanelOpen) loadAllWeeklySectors();
                              setSectorsPanelOpen((prev) => !prev);
                            }}
                          >
                            <span>Sectors</span>

                            <i
                              className={`fa-solid fa-chevron-${sectorsPanelOpen ? "up" : "down"
                                } text-secondary small`}
                            />
                          </button>

                          {sectorsPanelOpen && (
                            <div className="bg-body">
                              {sectorsFilterBody(true)}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Weekly Outlook Content */}
                  <div className="col-12 col-md-9">
                    {sectorOutlooks.length === 0 ? (
                      <div className="text-secondary small py-4 text-center border rounded-3">
                        Select at least 1 sector to view Weekly Outlook.
                      </div>
                    ) : (
                      <div className="row g-4 flex-nowrap flex-md-wrap overflow-x-auto hide-scrollbar pb-2">
                        {sectorOutlooks.map((group) => (
                          <div
                            className="col-9 col-md-4 flex-shrink-0"
                            key={group.sector}
                          >
                            <h3
                              className="fw-semibold text-uppercase text-body-secondary small mb-3 pb-2 border-bottom"
                              style={{ borderColor: "var(--bs-emphasis-color)" }}
                            >
                              <small>{group.sector}</small>
                            </h3>

                            <ul className="list-unstyled mb-0">
                              {weeklySectorLoading[group.sectorCode] ? (
                                <li className="small text-secondary">
                                  Loading...
                                </li>
                              ) : (
                                group.links.map((link) => (
                                  <li
                                    key={link.href}
                                    className="py-3 border-bottom"
                                  >
                                    <PressableAnchor
                                      href={link.href}
                                      className="d-block text-decoration-none primary-hover"
                                      aria-label={link.label}
                                    >
                                      {/* Symbol */}
                                      <span className="d-block fw-bold text-body-emphasis mb-1">
                                        {link.symbol}
                                      </span>
                                      {/* Title */}
                                      <span className="d-block small text-body-secondary mb-1">
                                        {link.symbol} Outlook for the Week
                                      </span>
                                      {/* Week range */}
                                      <span className="d-block text-body-secondary small">
                                        <small>{WEEK_RANGE}</small>
                                      </span>
                                    </PressableAnchor>
                                  </li>
                                ))
                              )}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* MUST READS (outside the page shell; same side padding as it) */}
        <div className="row mt-4">
          <section ref={readsRef} className="col-12">
            <div
            // className="bg-body p-3 rounded-3"
            >
              <div className="d-flex align-items-center justify-content-between mb-2 pb-1">
                <PressableLink
                  href="/news/must-reads"
                  className="text-decoration-none d-inline-flex align-items-center"
                >
                  <h2 className="fs-4 fw-semibold mb-0 text-body-emphasis title-link">
                    Must Reads
                    <i className="fa-solid fa-chevron-right ms-2 fa-xs text-muted" />
                  </h2>
                </PressableLink>
              </div>

              {readsItems.length === 0 && mustReadsLoaded ? (
                <div className="text-secondary small py-4 text-center border border-secondary">
                  No must-read stories available right now.
                </div>
              ) : (
                <div className="overflow-hidden w-100">
                  <div className="d-md-none">
                    {readsItems.slice(0, 4).map((item) => (
                      <MustReadMobileStory
                        key={`mobile-${item.id ?? item.slug}`}
                        item={item}
                        nearby={showReadImages}
                      />
                    ))}
                  </div>

                  <div
                    className="row g-3 flex-nowrap flex-lg-wrap overflow-x-auto d-none d-md-flex"
                    style={{
                      scrollbarWidth: "none",
                      msOverflowStyle: "none",
                    }}
                  >
                    {readsItems.slice(0, 4).map((item) => (
                      <div
                        key={item.id ?? item.slug}
                        className="col-11 col-md-6 col-lg-3 flex-shrink-0"
                      >
                        <PressableLink
                          href={newsHref(item, MUST_READS_CATEGORY)}
                          className="text-decoration-none d-block h-100"
                        >
                          <article className="h-100 overflow-hidden rounded-3">
                            <div
                              className="position-relative overflow-hidden rounded-3"
                              style={{ height: 190 }}
                            >
                              {item.image ? (
                                <HomeSectionImage
                                  nearby={showReadImages}
                                  src={item.image}
                                  alt={item.title}
                                  className="w-100 h-100 rounded-3 object-fit-cover"
                                  fill
                                  sizes="(max-width: 991px) 50vw, 25vw"
                                />
                              ) : (
                                <div className="w-100 h-100 bg-secondary d-flex align-items-center justify-content-center">
                                  <i className="fa-regular fa-image fa-2x text-white-50" />
                                </div>
                              )}

                              <div
                                className="position-absolute bottom-0 start-0 end-0"
                                style={{
                                  height: "80px",
                                  background:
                                    "linear-gradient(transparent, rgba(0,0,0,0.9))",
                                }}
                              />
                            </div>

                            <div className="pt-3 d-flex flex-column">
                              <h3 className="fw-semibold text-body-emphasis lh-sm fs-6 title-link">
                                {item.title}
                              </h3>

                              <div className="mt-auto d-flex align-items-center justify-content-between">
                                <span></span>
                              </div>
                            </div>
                          </article>
                        </PressableLink>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {readsItems.length > 0 && (
                <div className="mt-3 text-center">
                  <PressableLink
                    href="/news/must-reads"
                    className="text-primary text-decoration-none fw-semibold small"
                  >
                    View more{" "}
                    <i className="fa-solid fa-chevron-right ms-1 small" />
                  </PressableLink>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Full-width band, outside the page shell */}
        <div className="row mt-4">
          <div className="col-12">
            <StockMarketJournal />
          </div>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

