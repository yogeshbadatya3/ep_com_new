"use client";

import { ChevronsUpDown, ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { WatchlistButton } from "../../../../components/watchlist-button";
import { hasUsableQuote } from "../../../../lib/stock-exchange";
import { useStockExchange } from "./stock-exchange-context";

function formatNumber(value) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return String(value);
  }

  return number.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
function formatVolume(value) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return String(value);
  }

  return number.toLocaleString("en-IN");
}

function formatSigned(value) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return String(value);
  }

  return `${number >= 0 ? "+" : ""}${formatNumber(number)}`;
}
function formatHeroDate(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(String(value).includes("T") ? value : `${value}+05:30`);

  if (Number.isNaN(date.getTime())) {
    return "--";
  }

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function getValue(source, keys) {
  if (!source) {
    return null;
  }

  for (const key of keys) {
    const value = source[key];
    if (value !== null && value !== undefined && value !== "") {
      return value;
    }
  }

  return null;
}

function getNumber(source, keys) {
  const value = getValue(source, keys);
  if (value === null) return null;
  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

export function RatingHero({
  availableExchange,
  overallRating,
  protectedRatingSection,
  bseCode,
  changePercent,
  coCode,
  companyName,
  dayHigh,
  dayLow,
  lastUpdated,
  open,
  previousClose,
  price,
  priceDiff,
  sector,
  sectorRank,
  slug,
  symbol,
  volume,
  weekHigh,
  weekLow,
}) {
  const { exchange, quotes, loading, error, selectExchange } = useStockExchange();
  const exchangeQuote = quotes[exchange];
  const otherExchange =
    exchange === "nse"
      ? quotes.bse === undefined || hasUsableQuote(quotes.bse)
        ? "bse"
        : null
      : hasUsableQuote(quotes.nse)
        ? "nse"
        : null;
  // Only use server-rendered metric fallbacks for the initial exchange.
  const fallback = exchange === availableExchange
    ? { price, priceDiff, changePercent, open, previousClose, volume,
        dayLow, dayHigh, weekLow, weekHigh, lastUpdated }
    : {};
  const activeBseCode = getValue(exchangeQuote, [
    "Sc_code", "SC_CODE", "sc_code", "Sc_Code", "BSECode",
  ]) || bseCode;
  const activePrice = getNumber(exchangeQuote, ["Price", "price"]) ?? fallback.price;
  const activePriceDiff =
    getNumber(exchangeQuote, ["PriceDiff", "Pricediff", "priceDiff"]) ??
    fallback.priceDiff;
  const activeChangePercent =
    getNumber(exchangeQuote, ["change", "Change"]) ?? fallback.changePercent;
  const activeOpen =
    getNumber(exchangeQuote, ["open_Price", "Open_Price"]) ?? fallback.open;
  const activePreviousClose =
    getNumber(exchangeQuote, ["Oldprice", "OldPrice"]) ?? fallback.previousClose;
  const activeVolume = getNumber(exchangeQuote, ["Volume", "volume"]) ?? fallback.volume;
  const activeDayLow =
    getNumber(exchangeQuote, ["Low_Price", "LOW_PRICE", "low"]) ?? fallback.dayLow;
  const activeDayHigh =
    getNumber(exchangeQuote, ["High_Price", "HIGH_PRICE", "high"]) ?? fallback.dayHigh;
  const activeWeekLow = getNumber(exchangeQuote, ["LO_52_WK"]) ?? fallback.weekLow;
  const activeWeekHigh = getNumber(exchangeQuote, ["HI_52_WK"]) ?? fallback.weekHigh;
  const activeLastUpdated =
    getValue(exchangeQuote, ["Upd_Time", "upd_Time", "date"]) ?? fallback.lastUpdated;
  const isPositive = (activePriceDiff ?? activeChangePercent ?? 0) >= 0;
  const overall = ratingMeta(overallRating);
  const heroMetrics = [
    ["Open", formatNumber(activeOpen)],
    ["Prev. Close", formatNumber(activePreviousClose)],
    ["Volume", formatVolume(activeVolume)],
    [
      "Today's Range",
      `${formatNumber(activeDayLow)} - ${formatNumber(activeDayHigh)}`,
    ],
    [
      "52 Week Range",
      `${formatNumber(activeWeekLow)} - ${formatNumber(activeWeekHigh)}`,
    ],
  ];
  const topHeroMetrics = heroMetrics.slice(0, 3);
  const bottomHeroMetrics = heroMetrics.slice(3);

  return (
    <section
      data-bs-theme="dark"
      id="rating"
      className="rounded-2 text-body-emphasis overflow-hidden"
      style={{
        backgroundColor: "#132655",
      }}
      aria-label={`${companyName} rating summary`}
    >
      <div className="row g-0 align-items-stretch">
        {/* =========================
        LEFT SIDE
    ========================= */}
        <div className="col-12 col-xl-4 order-1 d-flex flex-column">
          {/* Company Information */}
          <div className="p-3 pb-2">
            <div className="d-flex align-items-center gap-2 mb-3">
              <h2 className="fs-3 fw-normal lh-sm mb-0 text-body-emphasis">
                {companyName}
              </h2>
              <WatchlistButton
                coCode={coCode}
                name={symbol || companyName}
                className="flex-shrink-0 d-none"
              />
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2 small text-body-secondary">
              {exchange === "nse" ? (
                <span className="d-inline-flex align-items-center gap-1">
                  {otherExchange ? (
                    <button
                      type="button"
                      className="btn btn-sm p-0 border-0 bg-transparent text-body-secondary"
                      onClick={() => selectExchange(otherExchange)}
                      disabled={loading}
                      title="Switch to BSE"
                      aria-label="Switch to BSE"
                    >
                      <ChevronsUpDown size={12} aria-hidden="true" />
                    </button>
                  ) : null}
                  <span>
                    NSE : <span className="ms-1">{symbol}</span>
                  </span>
                </span>
              ) : null}

              {exchange === "bse" ? (
                <span className="d-inline-flex align-items-center gap-1">
                  {otherExchange ? (
                    <button
                      type="button"
                      className="btn btn-sm p-0 border-0 bg-transparent text-body-secondary"
                      onClick={() => selectExchange(otherExchange)}
                      disabled={loading}
                      title="Switch to NSE"
                      aria-label="Switch to NSE"
                    >
                      <ChevronsUpDown size={12} aria-hidden="true" />
                    </button>
                  ) : null}
                  <span>
                    BSE : <span className="ms-1">{activeBseCode}</span>
                  </span>
                </span>
              ) : null}

              {sector ? (
                <span>
                  Sector : <span className="ms-1">{sector}</span>
                </span>
              ) : null}
            </div>
          </div>

          {/* Price */}
          <div className="p-3 pt-2">
            {loading ? (
              <small className="d-block mb-2" role="status">Loading exchange data…</small>
            ) : null}
            {error ? (
              <small className="d-block mb-2 text-warning" role="status">{error}</small>
            ) : null}
            <div className="d-flex flex-wrap align-items-end gap-2">
              <span className="fs-2 fw-bold lh-1 text-body-emphasis">
                {formatNumber(activePrice)}
              </span>

              <span
                className={
                  isPositive ? "text-success fs-6" : "text-danger fs-6"
                }
              >
                ({formatSigned(activeChangePercent)}%){" "}
                {formatSigned(activePriceDiff)}
              </span>
            </div>

            <small className="d-block small text-body-secondary mt-1">
              {formatHeroDate(activeLastUpdated)}
            </small>
          </div>

          {/* =========================
          METRICS
      ========================= */}
          <div className="border-top border-secondary border-opacity-50 flex-grow-1 d-flex flex-column">
            {/* Top 3 metrics */}
            <div className="row g-0">
              {topHeroMetrics.map(([label, value], index) => (
                <div className="col-4" key={label}>
                  <div
                    className={`h-100 ps-3 py-2 ${
                      index > 0
                        ? "border-start border-secondary border-opacity-50"
                        : ""
                    }`}
                  >
                    <small
                      className="d-block text-uppercase text-body-secondary fw-normal mb-1"
                      style={{ letterSpacing: "1.2px" }}
                    >
                      <small>{label}</small>
                    </small>

                    <p className="d-block text-body-emphasis text-break mb-0">
                      {value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom 2 metrics */}
            <div className="row g-0 border-top border-secondary border-opacity-50 flex-grow-1">
              {bottomHeroMetrics.map(([label, value], index) => (
                <div className="col-6" key={label}>
                  <div
                    className={`h-100 ps-3 py-2 ${
                      index > 0
                        ? "border-start border-secondary border-opacity-50"
                        : ""
                    }`}
                  >
                    <small
                      className="d-block text-uppercase  text-body-secondary fw-normal mb-1"
                      style={{ letterSpacing: "1.2px" }}
                    >
                      <small>{label}</small>
                    </small>

                    <p className="d-block text-body-emphasis text-break mb-0">
                      {value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* =========================
        OVERALL RATING
    ========================= */}
        <div className="col-12 col-xl-4 order-2">
          <div className="d-xl-none border-top border-secondary border-opacity-50" />

          <div
            className="rating-overall-panel border-start border-end border-secondary border-opacity-50 h-100 flex-column d-flex justify-content-center py-3"
          >
            <h2 className="fs-6 fw-bold lh-sm mb-1 text-body-emphasis text-center">
              {symbol || "Stock"} Overall Rating
            </h2>

            {sectorRank ? (
              <div className="text-center small lh-sm mb-2">
                <span className="d-block text-body-secondary">Current Sector Rank</span>
                <strong className="fs-6">#{sectorRank.current} of {sectorRank.total}</strong>
              </div>
            ) : null}

            <div className="rating-ring-row w-100 mx-auto" style={{ maxWidth: 300 }}>
              <div className="rating-ring-neighbor rating-ring-neighbor-previous">
                {sectorRank?.previous ? (
                  <Link
                    href={sectorRank.previous.href}
                    className="btn btn-sm btn-outline-light d-inline-flex align-items-center gap-1"
                    aria-label={`Previous sector stock, rank ${sectorRank.previous.rank}`}
                  >
                    <span aria-hidden="true">‹</span> #{sectorRank.previous.rank}
                  </Link>
                ) : null}
              </div>

              <div
                className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                style={{
                  background: `conic-gradient(#1478ff ${overall.percent}%, #eef3fb 0)`,
                  height: 160,
                  width: 160,
                }}
                aria-label={`Overall rating ${overall.value} out of 10`}
              >
                <div
                  className="rounded-circle d-flex flex-column align-items-center justify-content-center"
                  style={{
                    background: "#132655",
                    height: 124,
                    width: 124,
                  }}
                >
                  <strong className="fs-2 lh-1 text-body-emphasis">
                    {overall.value}
                  </strong>

                  <span className="small text-body-secondary">out of 10</span>

                  <small className={overall.className}>{overall.label}</small>
                </div>
              </div>

              <div className="rating-ring-neighbor rating-ring-neighbor-next">
                {sectorRank?.next ? (
                  <Link
                    href={sectorRank.next.href}
                    className="btn btn-sm btn-outline-light d-inline-flex align-items-center gap-1"
                    aria-label={`Next sector stock, rank ${sectorRank.next.rank}`}
                  >
                    #{sectorRank.next.rank} <span aria-hidden="true">›</span>
                  </Link>
                ) : null}
              </div>
            </div>

            <RatingLegend />
          </div>
        </div>

        {/* =========================
        FUNDAMENTAL + TECHNICAL
    ========================= */}
        <div className="col-12 col-xl-4 order-3">
          <div className="d-xl-none border-top border-secondary border-opacity-50" />

          {protectedRatingSection}

          <div className="d-flex flex-column align-items-center gap-2 text-center mt-3">
            <a
              className="btn btn-sm btn-outline-secondary text-body-emphasis fw-bold px-3 py-2 align-self-center"
              href="#stock-analysis"
              style={{ minWidth: 180 }}
            >
              View in-depth analysis →
            </a>

            <div className="d-grid gap-1 text-body-secondary my-2 my-lg-3">
              <span className="d-block small">
                All Research Content Provided by
              </span>

              <strong className="d-inline-flex align-items-center gap-2 lh-1 justify-content-center">
                <Image
                  alt="EquityPandit Investment Advisor"
                  src="/images/brand/logo-white.png"
                  width={114}
                  height={24}
                  style={{ height: 24, width: "auto" }}
                />

                <ExternalLink
                  size={16}
                  className="text-body-secondary"
                  aria-hidden="true"
                />
              </strong>

              <span className="d-block small">     01
                SEBI Registration No.: INA000006688
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function RatingTile({ title, meta, locked = false }) {
  const blurStyle = locked ? { filter: "blur(5px)", opacity: 0.8 } : undefined;

  return (
    <article className="rounded-2 flex-fill p-3 w-100 bg-transparent">
      <div className="small">
        {/* <h6 className="mb-2 small lh-base text-body-secondary">{title}</h6> */}

        {/* <small> */}
        <small
          className="d-block  text-body-secondary  text-uppercase  fw-normal mb-1"
          style={{ letterSpacing: "1.2px" }}
        >
          {title}
        </small>
        {/* </small> */}
        <div className="d-flex align-items-end my-2 my-lg-3">
          <strong className="fs-4 lh-1 text-body-emphasis" style={blurStyle}>
            {meta.value}
          </strong>
          <span className="lh-1 text-body-secondary">/10</span>
        </div>
        <small
          className={`d-block mb-1 ${meta.className} ${locked ? "invisible" : ""}`}
        >
          {meta.label}
        </small>
      </div>
      <div
        className="rounded-pill overflow-hidden w-100 bg-secondary-subtle"
        style={{ height: 4, ...blurStyle }}
      >
        <span
          className={`d-block h-100 ${meta.bgClassName}`}
          style={{ width: `${meta.percent}%` }}
          aria-hidden="true"
        />
      </div>
    </article>
  );
}

// Dummy values for the locked preview so real ratings never reach the DOM
function lockedRatingMeta() {
  return {
    value: "0.00",
    percent: 0,
    label: "Rating",
    className: "text-body-secondary",
    bgClassName: "bg-secondary",
  };
}

export function ProtectedRatingTiles({ fundamental, technical, locked = false }) {
  return (
    <div className="row g-0 justify-content-center align-items-stretch">
      <div className="col-6 col-sm">
        <div className="h-100 border-bottom border-secondary border-opacity-50">
          <RatingTile
            title={
              <>
                Fundamental{" "}
                <br className="d-xl-none" />
                Rating
              </>
            }
            meta={locked ? lockedRatingMeta() : ratingMeta(fundamental)}
            locked={locked}
          />
        </div>
      </div>
      <div className="col-6 col-sm">
        <div className="h-100 border-start border-bottom border-secondary border-opacity-50">
          <RatingTile
            title={
              <>
                Technical{" "}
                <br className="d-xl-none" />
                Rating
              </>
            }
            meta={locked ? lockedRatingMeta() : ratingMeta(technical)}
            locked={locked}
          />
        </div>
      </div>
    </div>
  );
}

function RatingLegend() {
  const items = [
    ["Poor", "0 - 3.9", "poor"],
    ["Average", "4 - 5.9", "average"],
    ["Good", "6 - 7.9", "good"],
    ["Excellent", "8 - 10", "excellent"],
  ];

  return (
    <div
      className="d-flex flex-wrap justify-content-center gap-3 mt-3"
      style={{ fontSize: 11 }}
      aria-label="Rating legend"
    >
      {items.map(([label, range, key]) => (
        <div className="d-flex flex-column align-items-start lh-sm" key={label}>
          <span
            className={`d-inline-flex align-items-center gap-1 ${ratingLegendClass(key)}`}
          >
            <i
              className={`d-inline-block rounded-circle ${ratingLegendBgClass(
                key,
              )}`}
              style={{
                height: 12,
                width: 12,
              }}
              aria-hidden="true"
            />
            {label}
          </span>
          <strong className="text-body-emphasis">{range}</strong>
        </div>
      ))}
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="col-6 col-md-4 col-xl-2">
      <span className="d-block small text-secondary">{label}</span>
      <span className="d-block fw-bold">{value || "--"}</span>
    </div>
  );
}

function ratingMeta(value) {
  const rating = Number(value);
  const safeRating = Number.isFinite(rating)
    ? Math.max(0, Math.min(10, rating))
    : 0;
  const label =
    safeRating >= 8
      ? "Excellent"
      : safeRating >= 6
        ? "Good"
        : safeRating >= 4
          ? "Average"
          : "Poor";

  return {
    value: safeRating.toFixed(2),
    percent: safeRating * 10,
    label,
    className: ratingLegendClass(label.toLowerCase()),
    bgClassName: ratingLegendBgClass(label.toLowerCase()),
  };
}

function ratingLegendClass(key) {
  return (
    {
      poor: "text-danger",
      average: "text-warning",
      good: "text-primary",
      excellent: "text-success",
    }[key] || "text-primary"
  );
}

function ratingLegendBgClass(key) {
  return (
    {
      poor: "bg-danger",
      average: "bg-warning",
      good: "bg-primary",
      excellent: "bg-success",
    }[key] || "bg-primary"
  );
}
