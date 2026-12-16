"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

const StockPerformanceChart = dynamic(() => import("./StockPerformanceChart"), {
  loading: () => (
    <div
      className="w-100 d-flex align-items-center justify-content-center text-muted"
      style={{ height: 250 }}
    >
      Loading chart...
    </div>
  ),
});

const INDEX_TABS = [
  { label: "Nifty 50", coCode: "20559", exchange: "nse" },
  { label: "Sensex", coCode: "20558", exchange: "bse" },
  { label: "Bank Nifty", coCode: "26753", exchange: "nse" },
  { label: "Finnifty", coCode: "41384", exchange: "nse" },
  { label: "Midcap Nifty", coCode: "75971", exchange: "nse" },
  { label: "India VIX", coCode: "29878", exchange: "nse" },
  { label: "GIFT Nifty", href: "/giftnifty", isNavigation: true },
];

const MarketRefreshContext = createContext({
  refreshCount: 0,
  refresh: () => {},
  isRefreshing: false,
});

// Sections that fetch their own data re-fetch when refreshCount changes.
export function useMarketRefreshCount() {
  return useContext(MarketRefreshContext).refreshCount;
}

export function MarketRefreshProvider({ children }) {
  const router = useRouter();
  const [refreshCount, setRefreshCount] = useState(0);
  const [isRefreshing, startTransition] = useTransition();

  const value = useMemo(
    () => ({
      refreshCount,
      isRefreshing,
      refresh() {
        setRefreshCount((count) => count + 1);
        startTransition(() => router.refresh());
      },
    }),
    [refreshCount, isRefreshing, router],
  );

  return (
    <MarketRefreshContext.Provider value={value}>
      {children}
    </MarketRefreshContext.Provider>
  );
}

export function MarketRefreshButton() {
  const { refresh, isRefreshing } = useContext(MarketRefreshContext);

  return (
    <button
      className="d-inline-flex align-items-center justify-content-center p-1 border-0 bg-transparent text-secondary"
      type="button"
      aria-label="Refresh market data"
      title="Refresh market data"
      disabled={isRefreshing}
      onClick={refresh}
    >
      <i
        className={`fa-solid fa-arrows-rotate${isRefreshing ? " fa-spin" : ""}`}
        aria-hidden="true"
      />
    </button>
  );
}

export function MarketOverview({ aside }) {
  const router = useRouter();
  const refreshCount = useMarketRefreshCount();

  const [activeIndex, setActiveIndex] = useState(INDEX_TABS[0]);
  const [quote, setQuote] = useState(null);

  useEffect(() => {
    if (activeIndex.isNavigation) {
      return;
    }

    const controller = new AbortController();

    setQuote(null);

    fetch(
      `/api/stocks/details?coCode=${activeIndex.coCode}&exchange=${activeIndex.exchange}`,
      {
        signal: controller.signal,
        cache: "no-store",
      },
    )
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) =>
        setQuote(
          Array.isArray(payload?.data) ? payload.data[0] : payload?.data,
        ),
      )
      .catch((error) => {
        if (error.name !== "AbortError") {
          setQuote(null);
        }
      });

    return () => controller.abort();
  }, [activeIndex, refreshCount]);

  const last = numberFrom(quote, [
    "Last",
    "last",
    "close_price",
    "Close",
    "Price",
    "price",
  ]);

  const change = numberFrom(quote, [
    "PriceDiff",
    "Pricediff",
    "netchg",
    "change",
    "diff",
  ]);

  const percent = numberFrom(quote, [
    "Change",
    "perchg",
    "pChange",
    "chng",
    "change",
  ]);

  const low = numberFrom(quote, ["Low", "low", "low_price", "Low_Price"]);

  const high = numberFrom(quote, ["High", "high", "high_price", "High_Price"]);

  const weekLow = numberFrom(quote, [
    "N52LOW",
    "B52LOW",
    "52WeekLow",
    "LO_52_WK",
  ]);

  const weekHigh = numberFrom(quote, [
    "N52HIGH",
    "B52HIGH",
    "52WeekHigh",
    "HI_52_WK",
  ]);

  return (
    <section className="overflow-hidden">
      <nav
        className="nav d-inline-flex flex-nowrap gap-3 overflow-x-auto overflow-y-hidden mb-0 hide-scrollbar w-100"
        role="tablist"
        aria-label="Market indices"
      >
        {INDEX_TABS.map((index) => {
          const isActive =
            !index.isNavigation && activeIndex.coCode === index.coCode;

          return (
            <button
              key={index.label}
              type="button"
              onClick={() => {
                if (index.isNavigation) {
                  router.push(index.href);
                  return;
                }

                setActiveIndex(index);
              }}
              aria-pressed={isActive}
              className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 px-0 py-2 bg-transparent fs-6  border-top-0 border-start-0 border-end-0 ${
                isActive
                  ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
                  : "text-body-secondary fw-normal"
              }`}
            >
              {index.label}
            </button>
          );
        })}
      </nav>
      <div className="row g-0 border-top align-items-stretch">
        {/* Left section */}
        <div className="col-12 col-md-4 col-xl-3 border-end">
          <div className="h-100 d-flex flex-column mt-3">
            <div className="border-bottom pb-3 mb-3 pe-3">
              <div className="fs-3 fw-bold lh-sm text-body-emphasis">
                {formatNumber(last)}
              </div>

              <span
                className={`badge rounded-pill bg-opacity-10 fw-semibold px-2 py-1 mt-1 ${tone(
                  change,
                )} ${tone(change).replace("text-", "bg-")}`}
              >
                {change > 0 ? "▲ " : change < 0 ? "▼ " : ""}
                {formatSigned(change)} ({formatSigned(percent)}%)
              </span>
            </div>

            <Range label="Day's High/Low" low={low} high={high} value={last} />

            <Range
              label="52 Week High/Low"
              low={weekLow}
              high={weekHigh}
              value={last}
            />
          </div>
        </div>

        {/* Chart section */}
        <div className="col-12 col-md-8 col-xl-6">
          <div className="ps-2 pe-xl-3 mt-3">
            <StockPerformanceChart
              coCode={activeIndex.coCode}
              exchange={activeIndex.exchange}
              companySymbol={activeIndex.label}
              quoteData={quote}
              defaultPeriod="1D"
              refreshKey={refreshCount}
            />
          </div>
        </div>

        {/* Aside (advance decline ratio) */}
        <div className="col-12 col-xl-3 ps-xl-4 position-relative">
          {/* Vertical separator from the chart (xl only, when side by side) */}
          <span
            className="border-start position-absolute top-0 start-0 h-100 d-none d-xl-block"
            aria-hidden="true"
          />
          {aside}
        </div>
      </div>
    </section>
  );
}

function Range({ label, low, high, value }) {
  const position =
    Number.isFinite(low) &&
    Number.isFinite(high) &&
    high !== low &&
    Number.isFinite(value)
      ? Math.min(100, Math.max(0, ((value - low) / (high - low)) * 100))
      : 50;

  return (
    <div className="mb-3 me-2">
      <div className="small fw-semibold mb-2">{label}</div>

      <div
        className="position-relative rounded-pill"
        style={{
          height: 4,
          background: "linear-gradient(90deg, #dc3545, #c9b392 50%, #198754)",
        }}
      >
        <span
          className="position-absolute"
          style={{
            left: `${position}%`,
            top: -6,
            transform: "translateX(-50%)",
            borderLeft: "5px solid transparent",
            borderRight: "5px solid transparent",
            borderTop: "7px solid #6c757d",
          }}
        />
      </div>

      <div className="d-flex justify-content-between mt-2 small">
        <span className="text-danger">
          {formatNumber(low)}
          <small className="d-block text-secondary">Low</small>
        </span>

        <span className="text-success text-end">
          {formatNumber(high)}
          <small className="d-block text-secondary">High</small>
        </span>
      </div>
    </div>
  );
}

function valueFrom(source, keys) {
  return keys
    .map((key) => source?.[key])
    .find((value) => value !== undefined && value !== null && value !== "");
}

function numberFrom(source, keys) {
  const value = Number(valueFrom(source, keys));
  return Number.isFinite(value) ? value : null;
}

function formatNumber(value) {
  return Number.isFinite(value)
    ? new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 2,
      }).format(value)
    : "--";
}

function formatSigned(value) {
  return Number.isFinite(value)
    ? `${value > 0 ? "+" : ""}${formatNumber(value)}`
    : "--";
}

function tone(value) {
  return value > 0
    ? "text-success"
    : value < 0
      ? "text-danger"
      : "text-secondary";
}
