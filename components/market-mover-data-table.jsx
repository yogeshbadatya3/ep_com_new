import Link from "next/link";
import { useMemo, useState } from "react";
import { marketMoverTabs, priceScanTabs } from "../lib/market-movers";
import { CommonTable } from "./CommonTable";
import { WatchlistButton } from "./watchlist-button";
import {
  LoginRequiredSection,
  lockedTableColumns,
} from "./auth/LoginRequiredSection";

const numberFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatNumber(value) {
  if (value == null || value === "") return "—";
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

// The feeds spell the company code differently
function rowCoCode(row) {
  return row.co_code ?? row.CO_CODE ?? row.Co_Code ?? row.coCode;
}

function normalizedRow(row, slug) {
  const currentSlug = String(slug || "");
  row = row || {};

  if (
    currentSlug === "penny-stocks-list-in-india" ||
    currentSlug.startsWith("stocks-under-")
  ) {
    return {
      key: row.coCode,
      coCode: rowCoCode(row),
      symbol: row.symbol,
      name: row.coName,
      price: row.price,
      open:
        row.open ??
        row.Price ??
        row.openPrice ??
        row.open_Price ??
        row.Open_Price,
      high: row.high ?? row.dayHigh ?? row.highPrice ?? row.High,
      low: row.low ?? row.dayLow ?? row.lowPrice ?? row.Low,
      previousClose: getPreviousClose(
        row.prevClose ?? row.previousClose ?? row.PrevClose ?? row.prv_price,
        row.price,
        row.diff,
      ),
      change: row.diff,
      changePercent: row.chng,
      weekHigh: row.high52,
      weekLow: row.low52,
    };
  }

  if (
    currentSlug === "52-week-high-stocks" ||
    currentSlug === "52-week-low-stocks"
  ) {
    return {
      ...row,
      key: row.scripCode || row.coCode || row.symbol || row.name,
      change: row.priceChange,
      changePercent: row.percent,
    };
  }

  return {
    key: row.sc_code,
    coCode: rowCoCode(row),
    symbol: row.symbol,
    name: row.lname || row.co_name,
    price: row.close_price ?? row.Close_price,
    open:
      row.Open_Price ??
      row.open_Price ??
      row.open_price ??
      row.DayOpen ??
      row.dayOpen ??
      row.Open ??
      row.open,

    high: row.high_price ?? row.High ?? row.DayHigh ?? row.dayHigh ?? row.high,

    low:
      row.low_price ??
      row.low_Price ??
      row.Low ??
      row.DayLow ??
      row.dayLow ??
      row.low,
    previousClose: getPreviousClose(
      row.PrevClose ?? row.prevClose ?? row.prev_close ?? row.prv_price,
      row.close_price ?? row.Close_price,
      row.netchg,
    ),
    change: row.netchg,
    changePercent: row.perchg,
    weekHigh: row["52WeekHigh"] || row["HI_52_WK"],
    weekLow: row["52WeekLow"] || row["LO_52_WK"],
  };
}

function ChangePercent({ value, withBrackets = false }) {
  const number = Number(value);
  const color = number < 0 ? "danger" : number > 0 ? "success" : "secondary";

  return (
    <span
      className={`d-inline-flex align-items-center ms-md-0 ms-1 text-${color}`}
    >
      {withBrackets ? "(" : null}
      {/* {number > 0 ? "+" : ""} */}
      {formatNumber(value)}%{withBrackets ? ")" : null}
    </span>
  );
}

export function RangeCell({ low, high, current, markerClass = "bg-success" }) {
  const numericLow = Number(low);
  const numericHigh = Number(high);
  const numericCurrent = Number(current);
  const range = numericHigh - numericLow;
  const position =
    Number.isFinite(numericLow) && Number.isFinite(numericHigh) && range > 0
      ? Math.min(
          100,
          Math.max(0, ((numericCurrent - numericLow) / range) * 100),
        )
      : 50;

  return (
    <div
      className="d-flex flex-column gap-1 ms-auto"
      style={{ width: "100%", minWidth: 112, maxWidth: 130 }}
    >
      <div className="d-flex justify-content-between gap-1 small text-secondary">
        <span>{formatNumber(low)}</span>
        <span>{formatNumber(high)}</span>
      </div>
      <div
        className="position-relative rounded-pill bg-secondary-subtle"
        style={{ height: 3 }}
      >
        <span
          className={`position-absolute top-50 translate-middle rounded-circle ${markerClass}`}
          style={{ left: `${position}%`, width: 7, height: 7 }}
        />
      </div>
    </div>
  );
}

export function MarketMoverDataTable({
  slug,
  description,
  data,
  exchange,
  period,
  currentPage = 1,
  perPage = 25,
  filters,
  // Other pages (e.g. the Market Today scans) reuse this table with their
  // own tabs, URL and row shape
  tabs: customTabs,
  basePath = "/screener",
  normalizeRow = normalizedRow,
  queryParams,
  locked = false,
}) {
  const pageSize = [25, 50, 100].includes(Number(perPage))
    ? Number(perPage)
    : 25;
  const [mobileMetricIndex, setMobileMetricIndex] = useState(0);
  const [showSymbols, setShowSymbols] = useState(true);
  const [sortConfig, setSortConfig] = useState(null);
  const tabs =
    customTabs ||
    (slug === "penny-stocks-list-in-india" ||
    String(slug || "").startsWith("stocks-under-")
      ? priceScanTabs
      : marketMoverTabs);
  const rows = useMemo(
    () =>
      (Array.isArray(data) ? data : []).map((row) => normalizeRow(row, slug)),
    [data, slug, normalizeRow],
  );
  const sortedRows = useMemo(() => {
    if (!sortConfig) return rows;

    return [...rows].sort((first, second) => {
      const firstValue = Number(first[sortConfig.key]);
      const secondValue = Number(second[sortConfig.key]);
      const safeFirst = Number.isFinite(firstValue) ? firstValue : 0;
      const safeSecond = Number.isFinite(secondValue) ? secondValue : 0;
      return sortConfig.direction === "asc"
        ? safeFirst - safeSecond
        : safeSecond - safeFirst;
    });
  }, [rows, sortConfig]);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(Math.max(Number(currentPage) || 1, 1), pageCount);
  const mobileMetrics = [
    {
      label: "CMP",
      render: (stock) => (
        <span className="d-flex w-100 flex-column align-items-end gap-1 lh-sm">
          <span>{formatNumber(stock.price)}</span>

          <span className="small">
            <span
              className={
                Number(stock.change) < 0
                  ? "text-danger"
                  : Number(stock.change) > 0
                    ? "text-success"
                    : "text-secondary"
              }
            >
              {/* {Number(stock.change) > 0 ? "+" : ""} */}
              {formatNumber(stock.change)}
            </span>
            <ChangePercent value={stock.changePercent} withBrackets={true} />
          </span>
        </span>
      ),
    },
    // {
    //   label: "Change",
    //   render: (stock) => (
    //     <span
    //       className={Number(stock.change) < 0 ? "text-danger" : "text-success"}
    //     >
    //       {Number(stock.change) > 0 ? "+" : ""}
    //       {formatNumber(stock.change)}
    //     </span>
    //   ),
    // },
    // {
    //   label: "Chg. %",
    //   render: (stock) => <ChangePercent value={stock.changePercent} />,
    // },
    { label: "Open", render: (stock) => formatNumber(stock.open) },
    {
      label: "Day range",
      render: (stock) => (
        <RangeCell low={stock.low} high={stock.high} current={stock.price} />
      ),
    },
    {
      label: "Prev. Close",
      render: (stock) => formatNumber(stock.previousClose),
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
  const mobileMetric = mobileMetrics[mobileMetricIndex];
  const marketTabs = (
    <nav
      className="nav d-inline-flex flex-nowrap gap-3 flex-grow-1 w-100 overflow-x-auto overflow-y-hidden mb-0 border-bottom rounded-top hide-scrollbar"
      role="tablist"
      aria-label="Market movers"
    >
      {tabs.map(([tabSlug, label]) => (
        <Link
          className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 px-0 pb-2 bg-transparent fs-6 ${
            tabSlug === slug
              ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
              : "text-body-secondary fw-normal"
          }`}
          href={`${basePath}/${tabSlug}`}
          key={tabSlug}
        >
          {label}
        </Link>
      ))}
    </nav>
  );

  function toggleSort(key) {
    setSortConfig((current) => ({
      key,
      direction:
        current?.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  }

  const columns = [
    {
      key: "symbol",
      cellTag: "th",
      title: (
        <span className="text-body-emphasis">Company</span>
        // <button
        //   className="btn border-0 p-0 text-body"
        //   type="button"
        //   aria-pressed={showSymbols}
        //   aria-label={`Showing ${showSymbols ? "stock symbols" : "company names"}. Click to show ${showSymbols ? "company names" : "stock symbols"}.`}
        //   onClick={() => setShowSymbols((current) => !current)}
        // >
        //   <span className="me-1 text-secondary" aria-hidden="true">↕</span>
        //   {showSymbols ? "Symbol" : "Company"}
        // </button>
      ),
      headerClassName: "text-start text-nowrap py-2 px-3 align-bottom",
      cellClassName: "py-3 px-3 text-start text-nowrap",
      render: (stock) => (
        <Link
          className="d-flex align-items-center gap-2 text-nowrap text-decoration-none screener-stock-link text-start"
          href={`/share-price/${stockSlug(stock.symbol)}`}
        >
          <span className="d-flex flex-column gap-1 w-100 overflow-hidden lh-sm">
            <span
              className="fw-bold text-truncate"
              style={{ maxWidth: "120px" }}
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
        </Link>
      ),
    },
    {
      key: "mobileMetric",
      title: (
        <button
          className="d-block w-100 bg-transparent border-0 p-0 text-end text-body-emphasis fw-bold"
          type="button"
          aria-label={`Showing ${mobileMetric.label}. Click to show the next column.`}
          onClick={() =>
            setMobileMetricIndex((index) => (index + 1) % mobileMetrics.length)
          }
        >
          <span className="me-1" aria-hidden="true">
            ‹›
          </span>
          {mobileMetric.label}
        </button>
      ),
      headerClassName: "d-md-none text-end text-nowrap py-2 px-3",
      cellClassName: "d-md-none py-2 px-3 text-end text-nowrap",
      // The watchlist bookmark sits beside the value on mobile instead of
      // taking its own column
      render: (stock) => (
        <span className="d-flex align-items-center justify-content-end gap-2">
          {mobileMetric.render(stock)}
          {renderWatchlist(stock)}
        </span>
      ),
    },
    ...[
      ["price", "CMP"],
      ["change", "Change"],
      ["changePercent", "Chg. %"],
      ["open", "Open"],
      ["previousClose", "Prev. close"],
      ["dayRange", "Day range"],
      ["weekRange", "52W range"],
    ].map(([key, label]) => ({
      key,
      title:
        key === "price" ? (
          <span className="d-block w-100 text-end">{label}</span>
        ) : key === "change" || key === "changePercent" ? (
          <button
            className="bg-transparent border-0 p-0 d-flex align-items-center justify-content-end gap-1 ms-auto"
            type="button"
            onClick={() => toggleSort(key)}
            aria-label={`Sort ${label} ${sortConfig?.key === key && sortConfig.direction === "asc" ? "descending" : "ascending"}`}
          >
            <span aria-hidden="true" className="fw-bold">
              {sortConfig?.key === key
                ? sortConfig.direction === "asc"
                  ? "\u2191"
                  : "\u2193"
                : "\u2195"}
            </span>
            {label}
          </button>
        ) : (
          label
        ),
      headerClassName: `d-none d-md-table-cell text-end text-nowrap py-2 px-2 text-body-emphasis fw-normal ${key === "weekRange" ? "pe-3" : ""}`,
      cellClassName: `d-none d-md-table-cell py-2 px-2 text-end text-nowrap ${key === "weekRange" ? "pe-3" : ""}`,
      render: (stock) => {
        if (key === "price") {
          return (
            <span className="d-block w-100 text-end">
              {formatNumber(stock.price)}
            </span>
          );
        }
        if (key === "dayRange") {
          return (
            <RangeCell
              low={stock.low}
              high={stock.high}
              current={stock.price}
            />
          );
        }
        if (key === "weekRange") {
          return (
            <RangeCell
              low={stock.weekLow}
              high={stock.weekHigh}
              current={stock.price}
              markerClass="bg-info"
            />
          );
        }
        if (key === "changePercent") {
          return <ChangePercent value={stock.changePercent} />;
        }
        if (key === "change") {
          const positive = Number(stock.change) > 0;
          return (
            <span
              className={
                Number(stock.change) < 0 ? "text-danger" : "text-success"
              }
            >
              {positive ? "+" : ""}
              {formatNumber(stock.change)}
            </span>
          );
        }
        return formatNumber(stock[key]);
      },
    })),
    {
      key: "watchlist",
      title: <span className="visually-hidden">Watchlist</span>,
      headerClassName: "d-none d-md-table-cell py-2 ps-2 pe-3",
      cellClassName: "d-none d-md-table-cell py-2 ps-2 pe-3 text-end",
      render: renderWatchlist,
    },
  ];

  function renderWatchlist(stock) {
    return (
      <WatchlistButton
        coCode={stock.coCode}
        name={stock.symbol || stock.name}
      />
    );
  }

  return (
    <div className="">
      <div
        className="sticky-top bg-body d-flex d-md-none flex-column gap-2 shadow-sm pt-1"
        style={{ top: 0 }}
      >
        {marketTabs}
        <div className="flex-shrink-0 pb-2">{filters}</div>
      </div>
      <div className="d-none d-md-flex flex-column flex-xl-row align-items-xl-end justify-content-between gap-3">
        {marketTabs}
        <div className="flex-shrink-0 align-self-end mb-2">{filters}</div>
      </div>

      {locked ? (
        <LoginRequiredSection
          label="Sign in to view these stocks"
          preview={renderTable(lockedTableColumns(columns))}
        >
          {renderTable(columns)}
        </LoginRequiredSection>
      ) : (
        renderTable(columns)
      )}
    </div>
  );

  function renderTable(visibleColumns) {
    return (
      <CommonTable
        columns={visibleColumns}
        data={sortedRows.map((stock) => ({
          ...stock,
          id: stock.key || stock.symbol,
        }))}
        caption={description}
        emptyTitle="Market data is temporarily unavailable"
        emptyMessage="Please try again shortly."
        pagination
        currentPage={safePage}
        pageSize={pageSize}
        pageSizeOptions={[25, 50, 100]}
        baseUrl={`${basePath}/${slug}`}
        queryParams={
          queryParams || {
            ...(exchange !== "nse" ? { exchange } : {}),
            ...(period && period !== "today" ? { period } : {}),
          }
        }
        paginationSummary={({ lastVisible, total }) =>
          `Showing ${Math.min(pageSize, lastVisible - (safePage - 1) * pageSize)} of ${total} ${exchange.toUpperCase()} stocks.`
        }
        tableClassName="small screener-stock-table"
        containerClassName="border-0"
        containerStyle={{ "--bs-border-radius-lg": "0.5rem" }}
        scrollable={false}
      />
    );
  }
}
