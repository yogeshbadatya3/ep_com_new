"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { CommonTable } from "../../../components/CommonTable";
import InfoPopover from "../../../components/InfoPopover";
import { CommonSidebar } from "../../../components/common/common-sidebar";
import { getBreadcrumbs } from "../../../lib/page-data";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import DhanStockActions from "../../../components/DhanStockActions";
import { WatchlistButton } from "../../../components/watchlist-button";

const pageBreadcrumbs = getBreadcrumbs("/share-price");
/* ==========================================================================
   Constants
========================================================================== */
const MARKET_CAP_MIN = 0;
const MARKET_CAP_MAX = 3000000;

const CLOSE_PRICE_MIN = 0;
const CLOSE_PRICE_MAX = 500000;

const MARKET_CAP_PRESETS = {
  small: {
    label: "Small Cap",
    min: 0,
    max: 50000,
  },
  mid: {
    label: "Mid Cap",
    min: 5000,
    max: 200000,
  },
  large: {
    label: "Large Cap",
    min: 20000,
    max: 2000000,
  },
};

/* ==========================================================================
   Formatting
========================================================================== */
function formatMarketCap(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return value;
  }

  return number.toLocaleString("en-IN");
}

function normalizeNumericInputValue(value) {
  return String(value ?? "").replace(/^0+(?=\d)/, "");
}

/* ==========================================================================
   Sector helpers
========================================================================== */
function getSectorCode(item) {
  return item?.sectorCode ?? item?.SectorCode ?? item?.code ?? item?.Code ?? "";
}

function getSectorName(item) {
  return item?.sectorName ?? item?.SectorName ?? item?.name ?? item?.Name ?? "";
}

/* ==========================================================================
   Stock Filters
========================================================================== */
function StockFilters({
  pathname,
  closeMobileFilters,
  sectorSearch,
  setSectorSearch,
  selectedSectors,
  toggleSector,
  filteredSectors,

  openFilter,
  setOpenFilter,

  marketCapMin,
  marketCapMax,
  marketCapType,

  closePriceMin,
  closePriceMax,

  setMarketCapMin,
  setMarketCapMax,
  setClosePriceMin,
  setClosePriceMax,

  handleMarketCapMinChange,
  handleMarketCapMaxChange,

  handleClosePriceMinChange,
  handleClosePriceMaxChange,

  applyMarketCapPreset,
  clearAll,
}) {
  return (
    <div className="border rounded-0">
      {/* ==================================================================
          FILTER HEADER
      ================================================================== */}
      <div className="d-flex justify-content-between align-items-center p-3 border-bottom">
        <strong>FILTERS</strong>

        <div className="d-flex align-items-center gap-3">
          {/* Existing CLEAR ALL */}
          <Link
            href="#"
            className="text-primary text-decoration-none fw-semibold"
            onClick={(event) => {
              event.preventDefault();
              clearAll();

              // Close drawer only when this is used on mobile
              if (closeMobileFilters) {
                closeMobileFilters();
              }
            }}
          >
            CLEAR ALL
          </Link>

          {/* Close button - mobile only */}
          <Link
            href="#"
            className="btn btn-outline-secondary btn-sm d-xl-none d-inline-flex align-items-center justify-content-center"
            style={{
              width: "36px",
              height: "36px",
            }}
            onClick={(event) => {
              event.preventDefault();
              closeMobileFilters?.();
            }}
            aria-label="Close filters"
          >
            <i className="fa-solid fa-xmark" />
          </Link>
        </div>
      </div>

      <div className="accordion accordion-flush">
        {/* ======================================================
            SECTORS
            ====================================================== */}
        <div className="accordion-item">
          <h2 className="accordion-header">
            <button
              type="button"
              className={`accordion-button text-body shadow-none ${
                openFilter !== "sectors" ? "collapsed" : ""
              }`}
              onClick={() =>
                setOpenFilter((current) =>
                  current === "sectors" ? "" : "sectors",
                )
              }
              aria-expanded={openFilter === "sectors"}
            >
              <strong>Sectors</strong>
            </button>
          </h2>

          {openFilter === "sectors" && (
            <div className="accordion-collapse show">
              <div className="accordion-body p-3">
                <input
                  type="search"
                  value={sectorSearch}
                  onChange={(event) => setSectorSearch(event.target.value)}
                  placeholder="Search sectors"
                  className="form-control form-control-sm mb-2"
                  aria-label="Search sectors"
                />

                <div
                  className="overflow-auto"
                  style={{
                    maxHeight: "280px",
                  }}
                >
                  {filteredSectors.length === 0 ? (
                    <div className="small text-secondary py-2">
                      No sectors found.
                    </div>
                  ) : (
                    filteredSectors.map((sector) => {
                      const isSelected = selectedSectors.includes(sector.code);

                      return (
                        <div
                          key={sector.code}
                          className="d-flex align-items-center gap-2 py-2 mb-0"
                          style={{
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            className="form-check-input m-0"
                            checked={isSelected}
                            onChange={() => toggleSector(sector.code)}
                          />

                          <small
                            className={
                              isSelected
                                ? "text-primary fw-semibold"
                                : "text-body"
                            }
                          >
                            <Link
                              href={`${pathname}?sectorCode=${encodeURIComponent([...new Set([...selectedSectors, sector.code])].join(","))}&page=1`}
                              prefetch={false}
                              onClick={(event) => {
                                event.preventDefault();
                                toggleSector(sector.code);
                              }}
                              aria-current={isSelected ? "page" : undefined}
                              className="text-reset text-decoration-none"
                            >
                              {sector.name}
                            </Link>
                          </small>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ======================================================
              MARKET CAP
            ====================================================== */}
        <div className="accordion-item">
          <h2 className="accordion-header">
            <button
              type="button"
              className={`accordion-button text-body shadow-none ${
                openFilter !== "marketCap" ? "collapsed" : ""
              }`}
              onClick={() =>
                setOpenFilter((current) =>
                  current === "marketCap" ? "" : "marketCap",
                )
              }
            >
              <strong>Market Cap (Cr)</strong>
            </button>
          </h2>

          {openFilter === "marketCap" && (
            <div className="accordion-collapse show">
              <div className="accordion-body p-3">
                <div className="mb-3 position-relative dual-range-wrapper">
                  <div className="position-absolute top-50 start-0 w-100 translate-middle-y bg-secondary-subtle rounded-pill dual-range-track" />
                  <div
                    className="position-absolute top-50 translate-middle-y bg-primary rounded-pill dual-range-track"
                    style={{
                      left: `${((marketCapMin - MARKET_CAP_MIN) / (MARKET_CAP_MAX - MARKET_CAP_MIN)) * 100}%`,
                      right: `${100 - ((marketCapMax - MARKET_CAP_MIN) / (MARKET_CAP_MAX - MARKET_CAP_MIN)) * 100}%`,
                    }}
                  />

                  <input
                    type="range"
                    min={MARKET_CAP_MIN}
                    max={MARKET_CAP_MAX}
                    value={marketCapMin}
                    onChange={(event) =>
                      setMarketCapMin(
                        Math.min(Number(event.target.value), marketCapMax - 1),
                      )
                    }
                    className="form-range position-absolute top-0 start-0 w-100 dual-range-input"
                  />

                  <input
                    type="range"
                    min={MARKET_CAP_MIN}
                    max={MARKET_CAP_MAX}
                    value={marketCapMax}
                    onChange={(event) =>
                      setMarketCapMax(
                        Math.max(Number(event.target.value), marketCapMin + 1),
                      )
                    }
                    className="form-range position-absolute top-0 start-0 w-100 dual-range-input"
                  />
                </div>

                <div className="d-flex align-items-center gap-3 mb-3">
                  <input
                    type="number"
                    min={MARKET_CAP_MIN}
                    max={marketCapMax}
                    value={marketCapMin}
                    onFocus={(event) => {
                      if (
                        event.currentTarget.value === String(MARKET_CAP_MIN)
                      ) {
                        event.currentTarget.select();
                      }
                    }}
                    onKeyDown={(event) => {
                      if (
                        event.currentTarget.value === String(MARKET_CAP_MIN) &&
                        /^\d$/.test(event.key)
                      ) {
                        event.preventDefault();
                        handleMarketCapMinChange(event.key);
                      }
                    }}
                    onChange={(event) =>
                      handleMarketCapMinChange(
                        normalizeNumericInputValue(event.currentTarget.value),
                      )
                    }
                    className="form-control form-control-sm"
                  />

                  <span className="text-secondary">to</span>

                  <input
                    type="number"
                    min={marketCapMin}
                    max={MARKET_CAP_MAX}
                    value={marketCapMax}
                    onChange={(event) =>
                      handleMarketCapMaxChange(
                        normalizeNumericInputValue(event.currentTarget.value),
                      )
                    }
                    className="form-control form-control-sm"
                  />
                </div>

                <div className="btn-group w-100" role="group">
                  {Object.entries(MARKET_CAP_PRESETS).map(([key, preset]) => (
                    <button
                      key={key}
                      type="button"
                      className={`btn btn-sm btn-outline-secondary ${
                        // marketCapType === preset ? "active" : ""
                        marketCapType === preset.label ? "active" : ""
                      }`}
                      onClick={() => applyMarketCapPreset(key)}
                    >
                      {key.charAt(0).toUpperCase() + key.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ======================================================
              CLOSE PRICE
            ====================================================== */}
        <div className="accordion-item">
          <h2 className="accordion-header">
            <button
              type="button"
              className={`accordion-button text-body shadow-none ${
                openFilter !== "closePrice" ? "collapsed" : ""
              }`}
              onClick={() =>
                setOpenFilter((current) =>
                  current === "closePrice" ? "" : "closePrice",
                )
              }
            >
              <strong>Close Price</strong>
            </button>
          </h2>

          {openFilter === "closePrice" && (
            <div className="accordion-collapse show">
              <div className="accordion-body p-3">
                <div className="mb-3 position-relative dual-range-wrapper">
                  <div className="position-absolute top-50 start-0 w-100 translate-middle-y bg-secondary-subtle rounded-pill dual-range-track" />
                  <div
                    className="position-absolute top-50 translate-middle-y bg-primary rounded-pill dual-range-track"
                    style={{
                      left: `${((closePriceMin - CLOSE_PRICE_MIN) / (CLOSE_PRICE_MAX - CLOSE_PRICE_MIN)) * 100}%`,
                      right: `${100 - ((closePriceMax - CLOSE_PRICE_MIN) / (CLOSE_PRICE_MAX - CLOSE_PRICE_MIN)) * 100}%`,
                    }}
                  />

                  <input
                    type="range"
                    min={CLOSE_PRICE_MIN}
                    max={CLOSE_PRICE_MAX}
                    value={closePriceMin}
                    onChange={(event) =>
                      setClosePriceMin(
                        Math.min(Number(event.target.value), closePriceMax - 1),
                      )
                    }
                    className="form-range position-absolute top-0 start-0 w-100 dual-range-input"
                  />

                  <input
                    type="range"
                    min={CLOSE_PRICE_MIN}
                    max={CLOSE_PRICE_MAX}
                    value={closePriceMax}
                    onChange={(event) =>
                      setClosePriceMax(
                        Math.max(Number(event.target.value), closePriceMin + 1),
                      )
                    }
                    className="form-range position-absolute top-0 start-0 w-100 dual-range-input"
                  />
                </div>

                <div className="d-flex align-items-center gap-3">
                  <input
                    type="number"
                    min={CLOSE_PRICE_MIN}
                    max={closePriceMax}
                    value={closePriceMin}
                    onFocus={(event) => {
                      if (event.target.value === String(CLOSE_PRICE_MIN)) {
                        event.currentTarget.select();
                      }
                    }}
                    onKeyDown={(event) => {
                      if (
                        event.currentTarget.value === String(CLOSE_PRICE_MIN) &&
                        /^\d$/.test(event.key)
                      ) {
                        event.preventDefault();
                        handleClosePriceMinChange(event.key);
                      }
                    }}
                    onChange={(event) => {
                      const normalizedValue = normalizeNumericInputValue(
                        event.currentTarget.value,
                      );

                      handleClosePriceMinChange(normalizedValue);
                    }}
                    className="form-control form-control-sm"
                  />

                  <span className="text-secondary">to</span>

                  <input
                    type="number"
                    min={closePriceMin}
                    max={CLOSE_PRICE_MAX}
                    value={closePriceMax}
                    onChange={(event) =>
                      handleClosePriceMaxChange(
                        normalizeNumericInputValue(event.currentTarget.value),
                      )
                    }
                    className="form-control form-control-sm"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   Share Price
========================================================================== */
export function SharePrice({
  initialRows = [],
  initialSectors = [],
  paginationMeta,
  currentPage = 1,
  perPage = 10,
  pageSizeOptions = [10, 25, 50],
  initialFilters = {},
  description,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [showSymbol, setShowSymbol] = useState(false);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isPending, startTransition] = useTransition();

  const [mobileMetricIndex, setMobileMetricIndex] = useState(0);
  const [sortConfig, setSortConfig] = useState(null);

  function getChangeClass(value) {
    const number = parseFloat(String(value).replace(/,/g, ""));

    if (number > 0) return "text-success";
    if (number < 0) return "text-danger";

    return "text-muted";
  }

  function renderCmp(stock) {
    const price = Number(stock?.price);

    if (!Number.isFinite(price)) {
      return <span className="text-muted">-</span>;
    }

    return (
      <span className="d-flex flex-column align-items-end">
        <span>
          {price.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </span>

        <span className="small d-md-none">
          <span className={getChangeClass(stock?.diff)}>
            {stock?.diff ?? "-"}
          </span>

          <span className={`ms-1 ${getChangeClass(stock?.chng)}`}>
            ({stock?.chng ?? "-"}%)
          </span>
        </span>
      </span>
    );
  }

  function toggleSort(key) {
    setSortConfig((current) => ({
      key,
      direction:
        current?.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  }

  function getSortIcon(key) {
    if (sortConfig?.key !== key) {
      return "↕";
    }

    return sortConfig.direction === "asc" ? "↑" : "↓";
  }

  function getSortDirection(key) {
    if (sortConfig?.key !== key) {
      return "ascending";
    }

    return sortConfig.direction === "asc" ? "descending" : "ascending";
  }

  function renderWatchlist(stock) {
    return (
      <WatchlistButton
        coCode={stock?.coCode}
        name={stock?.symbol || stock?.coName}
      />
    );
  }

  const mobileMetrics = [
    {
      key: "price",
      label: "CMP",
      render: renderCmp,
    },
    {
      key: "openPrice",
      label: "Open",
      render: (stock) => stock?.openPrice ?? "-",
    },
    {
      key: "highPrice",
      label: "High",
      render: (stock) => stock?.highPrice ?? "-",
    },
    {
      key: "lowPrice",
      label: "Low",
      render: (stock) => stock?.lowPrice ?? "-",
    },
    {
      key: "prevClose",
      label: "Prev. Close",
      render: (stock) => stock?.prevClose ?? "-",
    },
    {
      key: "marketCap",
      label: "Market Cap",
      render: (stock) => formatMarketCap(stock?.mCap),
    },
  ];

  const mobileMetric = mobileMetrics[mobileMetricIndex];

  const columns = [
    // {
    //   key: "company",
    //   cellTag: "th",
    //   title: (
    //     <div className="d-flex align-items-center gap-1">
    //       <span>{showSymbol ? "Symbol" : "Company"}</span>

    //       <button
    //         type="button"
    //         className="bg-transparent border-0 p-0 text-body-emphasis fw-bold"
    //         onClick={() => setShowSymbol((current) => !current)}
    //         aria-label={
    //           showSymbol ? "Show company names" : "Show company symbols"
    //         }
    //       >
    //         <i className="fa-solid fa-sort fa-2xs" />
    //       </button>
    //     </div>
    //   ),
    //   headerClassName: "text-start text-nowrap py-2",
    //   cellClassName: "py-2 text-nowrap fw-semibold",
    // },
    {
      key: "company",
      cellTag: "th",
      title: "Company",
      headerClassName: "text-start text-nowrap py-2 px-3",
      cellClassName: "py-3 px-3 text-nowrap",
    },
    {
      key: "mobileMetric",
      title: (
        <button
          type="button"
          className="bg-transparent border-0 p-0 text-body-emphasis fw-bold"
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
      headerClassName:
        "d-md-none text-end text-nowrap py-2 px-3 text-body-emphasis fw-semibold",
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
    {
      key: "price",
      title: "CMP",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: renderCmp,
    },
    {
      key: "diff",
      title: (
        <button
          type="button"
          className="bg-transparent border-0 p-0 d-inline-flex align-items-center gap-1"
          onClick={() => toggleSort("diff")}
          aria-label={`Sort Chg. ${getSortDirection("diff")}`}
        >
          <span className="text-body-emphasis fw-semibold" aria-hidden="true">
            {getSortIcon("diff")}
          </span>

          <span>Chg.</span>
        </button>
      ),
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => (
        <span className={getChangeClass(stock?.diff)}>
          {stock?.diff ?? "-"}
        </span>
      ),
    },
    {
      key: "chng",
      title: (
        <button
          type="button"
          className="bg-transparent border-0 p-0 d-inline-flex align-items-center gap-1"
          onClick={() => toggleSort("chng")}
          aria-label={`Sort Chg(%) ${getSortDirection("chng")}`}
        >
          <span className="text-body-emphasis fw-semibold" aria-hidden="true">
            {getSortIcon("chng")}
          </span>

          <span>Chg(%)</span>
        </button>
      ),
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => (
        <span className={getChangeClass(stock?.chng)}>
          {stock?.chng ?? "-"}%
        </span>
      ),
    },
    {
      key: "openPrice",
      title: "Open",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => stock?.openPrice ?? "-",
    },
    {
      key: "highPrice",
      title: "High",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => stock?.highPrice ?? "-",
    },
    {
      key: "lowPrice",
      title: "Low",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => stock?.lowPrice ?? "-",
    },
    {
      key: "prevClose",
      title: (
        <button
          type="button"
          className="bg-transparent border-0 p-0 d-inline-flex align-items-center gap-1"
          onClick={() => toggleSort("prevClose")}
          aria-label={`Sort Prev. Close ${getSortDirection("prevClose")}`}
        >
          <span className="text-body-emphasis fw-semibold" aria-hidden="true">
            {getSortIcon("prevClose")}
          </span>
          <span>Prev. Close</span>
        </button>
      ),
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => stock?.prevClose ?? "-",
    },
    {
      key: "mCap",
      title: (
        <button
          type="button"
          className="bg-transparent border-0 p-0 d-inline-flex align-items-center gap-1"
          onClick={() => toggleSort("mCap")}
          aria-label={`Sort Market Cap ${getSortDirection("mCap")}`}
        >
          <span className="text-body-emphasis fw-semibold" aria-hidden="true">
            {getSortIcon("mCap")}
          </span>

          <span>Market Cap</span>
        </button>
      ),
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (stock) => formatMarketCap(stock?.mCap),
    },
    {
      key: "watchlist",
      title: <span className="visually-hidden">Watchlist</span>,
      headerClassName: "d-none d-md-table-cell py-2 ps-2 pe-3",
      cellClassName: "d-none d-md-table-cell py-2 ps-2 pe-3 text-end",
      render: renderWatchlist,
    },
  ];

  /* ==========================================================================
     Detect header height
  ========================================================================== */
  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const header = document.querySelector("header");

    if (!header) {
      setHeaderHeight(0);
      return undefined;
    }

    const updateHeaderHeight = () => {
      const height = header.getBoundingClientRect().height;

      setHeaderHeight(Math.ceil(height));
    };

    updateHeaderHeight();

    const resizeObserver = new ResizeObserver(() => {
      updateHeaderHeight();
    });

    resizeObserver.observe(header);

    window.addEventListener("resize", updateHeaderHeight);
    window.addEventListener("orientationchange", updateHeaderHeight);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateHeaderHeight);
      window.removeEventListener("orientationchange", updateHeaderHeight);
    };
  }, []);

  /* ==========================================================================
     LOCK PAGE SCROLL WHILE MOBILE FILTERS ARE OPEN

     This version freezes the body at the current scroll position.
     It works more reliably on mobile browsers, including iOS Safari.
  ========================================================================== */
  useEffect(() => {
    if (!mobileFiltersOpen) {
      return undefined;
    }

    const scrollY = window.scrollY;

    const body = document.body;
    const html = document.documentElement;

    const originalBodyPosition = body.style.position;
    const originalBodyTop = body.style.top;
    const originalBodyWidth = body.style.width;
    const originalBodyOverflow = body.style.overflow;
    const originalBodyPaddingRight = body.style.paddingRight;
    const originalHtmlOverflow = html.style.overflow;

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";

    html.style.overflow = "hidden";

    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      body.style.position = originalBodyPosition;
      body.style.top = originalBodyTop;
      body.style.width = originalBodyWidth;
      body.style.overflow = originalBodyOverflow;
      body.style.paddingRight = originalBodyPaddingRight;

      html.style.overflow = originalHtmlOverflow;

      window.scrollTo(0, scrollY);
    };
  }, [mobileFiltersOpen]);

  /* ==========================================================================
     Close mobile filter with Escape
  ========================================================================== */
  useEffect(() => {
    if (!mobileFiltersOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMobileFiltersOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileFiltersOpen]);

  /* ==========================================================================
     Initial filters
  ========================================================================== */
  const initialSelectedSectors = initialFilters?.sectorCode
    ? [
        ...new Set(
          String(initialFilters.sectorCode)
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
        ),
      ]
    : [];

  const [sectorSearch, setSectorSearch] = useState("");

  const [selectedSectors, setSelectedSectors] = useState(
    initialSelectedSectors,
  );

  const [marketCapType, setMarketCapType] = useState(
    initialFilters?.marketCapType || "",
  );

  const [marketCapMin, setMarketCapMin] = useState(
    Number.isFinite(initialFilters?.minMarketCap)
      ? initialFilters.minMarketCap
      : MARKET_CAP_MIN,
  );

  const [marketCapMax, setMarketCapMax] = useState(
    Number.isFinite(initialFilters?.maxMarketCap)
      ? initialFilters.maxMarketCap
      : MARKET_CAP_MAX,
  );

  const [closePriceMin, setClosePriceMin] = useState(
    Number.isFinite(initialFilters?.minPrice)
      ? initialFilters.minPrice
      : CLOSE_PRICE_MIN,
  );

  const [closePriceMax, setClosePriceMax] = useState(
    Number.isFinite(initialFilters?.maxPrice)
      ? initialFilters.maxPrice
      : CLOSE_PRICE_MAX,
  );

  const [openFilter, setOpenFilter] = useState("sectors");

  /* ==========================================================================
     Keep local state synchronized with server URL state
  ========================================================================== */
  useEffect(() => {
    const nextSelectedSectors = initialFilters?.sectorCode
      ? String(initialFilters.sectorCode)
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : [];

    setSelectedSectors(nextSelectedSectors);

    setMarketCapType(initialFilters?.marketCapType || "");

    setMarketCapMin(
      Number.isFinite(initialFilters?.minMarketCap)
        ? initialFilters.minMarketCap
        : MARKET_CAP_MIN,
    );

    setMarketCapMax(
      Number.isFinite(initialFilters?.maxMarketCap)
        ? initialFilters.maxMarketCap
        : MARKET_CAP_MAX,
    );

    setClosePriceMin(
      Number.isFinite(initialFilters?.minPrice)
        ? initialFilters.minPrice
        : CLOSE_PRICE_MIN,
    );

    setClosePriceMax(
      Number.isFinite(initialFilters?.maxPrice)
        ? initialFilters.maxPrice
        : CLOSE_PRICE_MAX,
    );
  }, [
    initialFilters?.sectorCode,
    initialFilters?.marketCapType,
    initialFilters?.minMarketCap,
    initialFilters?.maxMarketCap,
    initialFilters?.minPrice,
    initialFilters?.maxPrice,
  ]);

  /* ==========================================================================
     Pagination metadata
  ========================================================================== */
  const totalRecords =
    Number(
      paginationMeta?.totalRecords ??
        paginationMeta?.total ??
        paginationMeta?.count ??
        0,
    ) || 0;

  const totalPages =
    Number(
      paginationMeta?.totalPages ??
        paginationMeta?.pages ??
        Math.ceil(totalRecords / perPage),
    ) || 1;

  /* ==========================================================================
     Sector lookup
  ========================================================================== */
  const sectorMap = useMemo(() => {
    const map = new Map();

    initialSectors.forEach((item) => {
      const code = getSectorCode(item);
      const name = getSectorName(item);

      if (!code || !name) {
        return;
      }

      map.set(String(code), String(name));
    });

    return map;
  }, [initialSectors]);

  /* ==========================================================================
     Stock rows
  ========================================================================== */
  const stockRows = useMemo(() => {
    return initialRows.map((item) => {
      const sectorCode = String(item?.sectorCode ?? item?.SectorCode ?? "");

      return {
        ...item,
        sectorCode,
        sectorName:
          item?.sectorName ||
          item?.SectorName ||
          sectorMap.get(sectorCode) ||
          "-",
      };
    });
  }, [initialRows, sectorMap]);

  /* ==========================================================================
     Sectors
  ========================================================================== */
  const sectors = useMemo(() => {
    const sectorsByCode = new Map();

    initialSectors.forEach((item) => {
      const sector = {
        code: String(getSectorCode(item)),
        name: String(getSectorName(item)),
      };

      if (sector.code && sector.name && !sectorsByCode.has(sector.code)) {
        sectorsByCode.set(sector.code, sector);
      }
    });

    return [...sectorsByCode.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [initialSectors]);

  const filteredSectors = useMemo(() => {
    const search = sectorSearch.trim().toLowerCase();

    if (!search) {
      return sectors;
    }

    return sectors.filter((sector) =>
      sector.name.toLowerCase().includes(search),
    );
  }, [sectors, sectorSearch]);

  /* ==========================================================================
     Table data
  ========================================================================== */
  const sortedStockRows = useMemo(() => {
    if (!sortConfig) {
      return stockRows;
    }

    return [...stockRows].sort((a, b) => {
      const first = Number(a?.[sortConfig.key]);
      const second = Number(b?.[sortConfig.key]);

      const firstValid = Number.isFinite(first);
      const secondValid = Number.isFinite(second);

      if (!firstValid && !secondValid) {
        return 0;
      }

      if (!firstValid) {
        return 1;
      }

      if (!secondValid) {
        return -1;
      }

      return sortConfig.direction === "asc" ? first - second : second - first;
    });
  }, [stockRows, sortConfig]);

  const sharePriceData = useMemo(() => {
    return sortedStockRows.map((item, index) => {
      return {
        id: item?.coCode ?? item?.symbol ?? index,

        // company: (
        //   <Link
        //     href={`/share-price/${item?.symbol?.toLowerCase()}`}
        //     className="text-decoration-none text-body fw-bold text-truncate d-block"
        //     style={{ maxWidth: "200px" }}
        //   >
        //     {showSymbol ? item?.symbol || "-" : item?.coName || "-"}
        //   </Link>
        // ),
        company: (
          <span className="d-flex flex-column text-nowrap">
            <Link
              href={`/share-price/${item?.symbol?.toLowerCase()}`}
              className="text-body text-decoration-none fw-bold primary-hover"
            >
              {item?.symbol || "-"}
            </Link>

            <span
              className="small fw-normal text-muted text-truncate d-block"
              style={{ maxWidth: "120px" }}
            >
              {item?.coName || "-"}
            </span>
          </span>
        ),

        price: item?.price,
        diff: item?.diff,
        chng: item?.chng,
        openPrice: item?.openPrice,
        highPrice: item?.highPrice,
        lowPrice: item?.lowPrice,
        prevClose: item?.prevClose,
        mCap: item?.mCap,
        coCode: item?.coCode,
        symbol: item?.symbol,
        coName: item?.coName,
      };
    });
  }, [sortedStockRows, showSymbol]);

  /* ==========================================================================
     Filter handlers
  ========================================================================== */
  function handleFilterChange(filters) {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(filters).forEach(([key, value]) => {
      if (value === null || value === "") params.delete(key);
      else params.set(key, String(value));
    });

    params.set("page", "1");

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  function handleMarketCapMinChange(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return;
    }

    const nextValue = Math.max(MARKET_CAP_MIN, Math.min(number, marketCapMax));

    handleFilterChange({
      marketCapType: "",
      minMarketCap: nextValue === MARKET_CAP_MIN ? null : nextValue,
    });
    setMarketCapType("");
    setMarketCapMin(nextValue);
  }

  function handleMarketCapMaxChange(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return;
    }

    const nextValue = Math.min(MARKET_CAP_MAX, Math.max(number, marketCapMin));

    handleFilterChange({
      marketCapType: "",
      maxMarketCap: nextValue === MARKET_CAP_MAX ? null : nextValue,
    });
    setMarketCapType("");
    setMarketCapMax(nextValue);
  }

  function handleClosePriceMinChange(value) {
    const normalizedValue = normalizeNumericInputValue(value);
    const number = Number(normalizedValue);

    if (!Number.isFinite(number)) {
      return;
    }

    const nextValue = Math.max(
      CLOSE_PRICE_MIN,
      Math.min(number, closePriceMax),
    );

    handleFilterChange({
      minPrice: nextValue === CLOSE_PRICE_MIN ? null : nextValue,
    });
    setClosePriceMin(nextValue);
  }

  function handleClosePriceMaxChange(value) {
    const normalizedValue = normalizeNumericInputValue(value);
    const number = Number(normalizedValue);

    if (!Number.isFinite(number)) {
      return;
    }

    const nextValue = Math.min(
      CLOSE_PRICE_MAX,
      Math.max(number, closePriceMin),
    );

    handleFilterChange({
      maxPrice: nextValue === CLOSE_PRICE_MAX ? null : nextValue,
    });
    setClosePriceMax(nextValue);
  }

  function updateMarketCapMin(value) {
    const nextValue = Math.min(Number(value), marketCapMax - 1);
    handleFilterChange({
      minMarketCap: nextValue === MARKET_CAP_MIN ? null : nextValue,
      marketCapType: "",
    });
    setMarketCapType("");
    setMarketCapMin(nextValue);
  }

  function updateMarketCapMax(value) {
    const nextValue = Math.max(Number(value), marketCapMin + 1);
    handleFilterChange({
      maxMarketCap: nextValue === MARKET_CAP_MAX ? null : nextValue,
      marketCapType: "",
    });
    setMarketCapType("");
    setMarketCapMax(nextValue);
  }

  function updateClosePriceMin(value) {
    const nextValue = Math.min(Number(value), closePriceMax - 1);
    handleFilterChange({
      minPrice: nextValue === CLOSE_PRICE_MIN ? null : nextValue,
    });
    setClosePriceMin(nextValue);
  }

  function updateClosePriceMax(value) {
    const nextValue = Math.max(Number(value), closePriceMin + 1);
    handleFilterChange({
      maxPrice: nextValue === CLOSE_PRICE_MAX ? null : nextValue,
    });
    setClosePriceMax(nextValue);
  }

  // function applyMarketCapPreset(type) {
  //   const marketCap = MARKET_CAP_PRESETS[type];

  //   if (!marketCap) {
  //     return;
  //   }

  //   setMarketCapType(marketCap);
  //   setMarketCapMin(MARKET_CAP_MIN);
  //   setMarketCapMax(MARKET_CAP_MAX);
  // }
  function applyMarketCapPreset(type) {
    const preset = MARKET_CAP_PRESETS[type];

    if (!preset) {
      return;
    }

    handleFilterChange({
      marketCapType: preset.label,
      minMarketCap: preset.min === MARKET_CAP_MIN ? null : preset.min,
      maxMarketCap: preset.max === MARKET_CAP_MAX ? null : preset.max,
    });
    setMarketCapType(preset.label);
    setMarketCapMin(preset.min);
    setMarketCapMax(preset.max);
  }

  function toggleSector(sectorCode) {
    const code = String(sectorCode);
    const nextSectors = selectedSectors.includes(code)
      ? selectedSectors.filter((item) => item !== code)
      : [...selectedSectors, code];

    handleFilterChange({
      sectorCode: nextSectors.length ? nextSectors.join(",") : null,
    });
    setSelectedSectors(nextSectors);
  }

  function removeSector(sectorCode) {
    const nextSectors = selectedSectors.filter(
      (item) => item !== String(sectorCode),
    );
    handleFilterChange({
      sectorCode: nextSectors.length ? nextSectors.join(",") : null,
    });
    setSelectedSectors(nextSectors);
  }

  function clearAll() {
    handleFilterChange({
      sectorCode: null,
      marketCapType: "",
      minMarketCap: null,
      maxMarketCap: null,
      minPrice: null,
      maxPrice: null,
    });
    setSectorSearch("");
    setSelectedSectors([]);
    setMarketCapType("");
    setMarketCapMin(MARKET_CAP_MIN);
    setMarketCapMax(MARKET_CAP_MAX);
    setClosePriceMin(CLOSE_PRICE_MIN);
    setClosePriceMax(CLOSE_PRICE_MAX);
  }

  /* ==========================================================================
     Reusable filter props
  ========================================================================== */
  const filterProps = {
    pathname,
    closeMobileFilters: () => setMobileFiltersOpen(false),
    sectorSearch,
    setSectorSearch,

    selectedSectors,
    toggleSector,
    filteredSectors,

    openFilter,
    setOpenFilter,

    marketCapMin,
    marketCapMax,
    marketCapType,

    closePriceMin,
    closePriceMax,

    setMarketCapMin: updateMarketCapMin,
    setMarketCapMax: updateMarketCapMax,
    setClosePriceMin: updateClosePriceMin,
    setClosePriceMax: updateClosePriceMax,

    handleMarketCapMinChange,
    handleMarketCapMaxChange,

    handleClosePriceMinChange,
    handleClosePriceMaxChange,

    applyMarketCapPreset,
    clearAll,
  };

  /* ==========================================================================
     Pagination
  ========================================================================== */
  const paginationQueryParams = {
    search: initialFilters?.search,
    exchange: initialFilters?.exchange,
    sectorCode: initialFilters?.sectorCode,
    marketCapType: initialFilters?.marketCapType,
    minMarketCap: initialFilters?.minMarketCap,
    maxMarketCap: initialFilters?.maxMarketCap,
    minPrice: initialFilters?.minPrice,
    maxPrice: initialFilters?.maxPrice,
  };

  /* ==========================================================================
     Mobile drawer styles
  ========================================================================== */
  const mobileDrawerStyle = {
    position: "fixed",
    top: `${headerHeight}px`,
    right: 0,
    bottom: 0,
    width: "min(380px, 92vw)",
    maxWidth: "100vw",
    backgroundColor: "var(--bs-body-bg)",
    zIndex: 1055,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    transform: mobileFiltersOpen ? "translateX(0)" : "translateX(100%)",
    transition: "transform 0.25s ease-in-out",
    boxShadow: mobileFiltersOpen ? "-8px 0 30px rgba(0, 0, 0, 0.12)" : "none",
    visibility: mobileFiltersOpen ? "visible" : "hidden",
    overscrollBehavior: "contain",
  };

  const mobileBackdropStyle = {
    position: "fixed",
    top: `${headerHeight}px`,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    zIndex: 1050,
    opacity: mobileFiltersOpen ? 1 : 0,
    visibility: mobileFiltersOpen ? "visible" : "hidden",
    transition: "opacity 0.25s ease-in-out, visibility 0.25s ease-in-out",
    touchAction: "none",
  };

  return (
    <BootstrapPageShell>
      <div className="row g-4 align-items-start seo-layout">
        <div className="col-12">
          <div className="d-flex flex-column flex-md-row justify-content-between gap-2 mb-3 mb-xl-0">
            <div className="min-w-0">
              <Breadcrumbs breadcrumbs={pageBreadcrumbs} />
            </div>
            <div className="flex-shrink-0">
              <DhanStockActions />
            </div>
          </div>
          {/* ================================================================
              TITLE + MOBILE FILTER
          ================================================================ */}
          <div className="d-flex justify-content-between align-items-center gap-3">
            <div className="d-flex align-items-center gap-2">
              <h1 className="fs-3 fw-bold lh-sm mb-0 text-body-emphasis">
                Latest Share Prices
              </h1>
              <InfoPopover description={description} />
            </div>

            <Link
              href="#mobileStockFilters"
              className="btn btn-outline-primary d-xl-none d-inline-flex align-items-center gap-2 flex-shrink-0"
              onClick={(event) => {
                event.preventDefault();
                setMobileFiltersOpen(true);
              }}
              aria-controls="mobileStockFilters"
              aria-expanded={mobileFiltersOpen}
            >
              <i className="fa-solid fa-sliders"></i>
            </Link>
          </div>

          <div className="mt-3">
            <div className="row g-3">
              {/* ============================================================
                  DESKTOP FILTER
              ============================================================ */}
              <div className="col-12 col-xl-3 d-none d-xl-block">
                <StockFilters {...filterProps} />
              </div>

              {/* ============================================================
                  TABLE
              ============================================================ */}
              <div className="col-12 col-xl-9">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="text-muted">
                    Search results{" "}
                    <span className="fw-semibold text-body">
                      {totalRecords} Stocks
                    </span>
                  </span>
                </div>

                {/* ==========================================================
                    APPLIED FILTERS
                ========================================================== */}
                {(selectedSectors.length > 0 ||
                  marketCapType ||
                  marketCapMin !== MARKET_CAP_MIN ||
                  marketCapMax !== MARKET_CAP_MAX ||
                  closePriceMin !== CLOSE_PRICE_MIN ||
                  closePriceMax !== CLOSE_PRICE_MAX) && (
                  <div className="d-flex flex-wrap gap-2 mb-3">
                    {selectedSectors.map((sectorCode) => {
                      const sector = sectors.find(
                        (item) => item.code === sectorCode,
                      );

                      if (!sector) {
                        return null;
                      }

                      return (
                        <span
                          key={sectorCode}
                          className="d-inline-flex align-items-center gap-2 border rounded-pill px-3 py-2 small"
                        >
                          <span>{sector.name}</span>

                          <Link
                            href="#"
                            className="text-secondary text-decoration-none"
                            onClick={(event) => {
                              event.preventDefault();
                              removeSector(sectorCode);
                            }}
                            aria-label={`Remove ${sector.name} filter`}
                          >
                            <i className="fa-solid fa-xmark" />
                          </Link>
                        </span>
                      );
                    })}

                    {/* Market Cap */}
                    {(marketCapType ||
                      marketCapMin !== MARKET_CAP_MIN ||
                      marketCapMax !== MARKET_CAP_MAX) && (
                      <span className="d-inline-flex align-items-center gap-2 border rounded-pill px-3 py-2 small">
                        <span>
                          Market Cap:{" "}
                          {marketCapType
                            ? marketCapType
                            : `${formatMarketCap(
                                marketCapMin,
                              )} - ${formatMarketCap(marketCapMax)}`}
                        </span>

                        <Link
                          href="#"
                          className="text-secondary text-decoration-none"
                          onClick={(event) => {
                            event.preventDefault();

                            handleFilterChange({
                              marketCapType: "",
                              minMarketCap: null,
                              maxMarketCap: null,
                            });
                            setMarketCapType("");
                            setMarketCapMin(MARKET_CAP_MIN);
                            setMarketCapMax(MARKET_CAP_MAX);
                          }}
                          aria-label="Remove Market Cap filter"
                        >
                          <i className="fa-solid fa-xmark" />
                        </Link>
                      </span>
                    )}

                    {/* Close Price */}
                    {(closePriceMin !== CLOSE_PRICE_MIN ||
                      closePriceMax !== CLOSE_PRICE_MAX) && (
                      <span className="d-inline-flex align-items-center gap-2 border rounded-pill px-3 py-2 small">
                        <span>
                          Close Price: ₹{closePriceMin.toLocaleString("en-IN")}{" "}
                          - ₹{closePriceMax.toLocaleString("en-IN")}
                        </span>

                        <Link
                          href="#"
                          className="text-secondary text-decoration-none"
                          onClick={(event) => {
                            event.preventDefault();

                            handleFilterChange({
                              minPrice: null,
                              maxPrice: null,
                            });
                            setClosePriceMin(CLOSE_PRICE_MIN);
                            setClosePriceMax(CLOSE_PRICE_MAX);
                          }}
                          aria-label="Remove Close Price filter"
                        >
                          <i className="fa-solid fa-xmark" />
                        </Link>
                      </span>
                    )}
                  </div>
                )}

                {/* ==========================================================
                    TABLE
                ========================================================== */}
                <div
                  aria-label="Share price table"
                  className={isPending ? "opacity-50" : ""}
                >
                  <CommonTable
                    columns={columns}
                    data={sharePriceData}
                    caption="Share price details"
                    emptyTitle="No Share Price Data"
                    emptyMessage="Please check again later."
                    pagination={true}
                    serverPagination={true}
                    currentPage={currentPage}
                    paginationTotalPages={totalPages}
                    paginationTotalRecords={totalRecords}
                    pageSize={perPage}
                    pageSizeOptions={pageSizeOptions}
                    baseUrl="/share-price"
                    queryParams={paginationQueryParams}
                    tableClassName="small screener-stock-table"
                    containerClassName="border-0"
                    containerStyle={{ "--bs-border-radius-lg": "0.5rem" }}
                    itemLabel="stocks"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================
            SIDEBAR
        ================================================================ */}
        <div className="col-12 col-xl-3 d-none">
          <CommonSidebar ariaLabel="Share price related market links" />
        </div>
      </div>

      {/* ====================================================================
          MOBILE FILTER BACKDROP
      ==================================================================== */}
      <div
        aria-hidden="true"
        onClick={() => setMobileFiltersOpen(false)}
        style={mobileBackdropStyle}
      />

      {/* ====================================================================
          MOBILE FILTER DRAWER
      ==================================================================== */}
      <aside
        id="mobileStockFilters"
        aria-label="Mobile stock filters"
        aria-hidden={!mobileFiltersOpen}
        style={mobileDrawerStyle}
      >
        {/* ================================================================
            DRAWER HEADER
        ================================================================ */}
        <div
          className="d-flex align-items-center justify-content-end flex-shrink-0 d-none"
          style={{
            minHeight: "64px",
            padding: "0 16px",
          }}
        >
          <h2 className="fs-5 mb-0 fw-bold">Filters</h2>
          <Link
            href="#"
            className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center justify-content-center"
            style={{
              width: "36px",
              height: "36px",
            }}
            onClick={(event) => {
              event.preventDefault();
              setMobileFiltersOpen(false);
            }}
            aria-label="Close filters"
          >
            <i className="fa-solid fa-xmark" />
          </Link>
        </div>

        {/* ================================================================
            DRAWER CONTENT
        ================================================================= */}
        <div
          className="flex-grow-1 overflow-auto"
          style={{
            minHeight: 0,
            WebkitOverflowScrolling: "touch",
            overscrollBehavior: "contain",
          }}
        >
          <StockFilters {...filterProps} />
        </div>
      </aside>
    </BootstrapPageShell>
  );
}
