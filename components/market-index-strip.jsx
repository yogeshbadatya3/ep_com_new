"use client";

import { useState } from "react";
import Link from "next/link";
import { MiniReturnChart } from "./mini-return-chart";
import { formatTradeTime } from "./GiftNiftyWidget";

export function MarketIndexStrip({
  indexes = [],
  quotes = [],
  oneDayCharts = {},
  giftNifty = null,
  giftNiftyAsOf = "",
}) {
  const quotesByCode = Object.fromEntries(
    quotes.filter((item) => item?.coCode).map((item) => [item.coCode, item]),
  );

  const giftLast = numberFrom(giftNifty, ["Price", "price", "Last", "last"]);

  return (
    <section aria-label="Market index snapshot">
      <div className="row g-2 flex-nowrap overflow-x-auto overflow-y-hidden hide-scrollbar">
        <div className="col-5 col-sm-3 col-md-3 col-xl">
          <IndexCard
            href="/giftnifty"
            label="Gift Nifty Live"
            last={giftLast}
            change={numberFrom(giftNifty, ["PriceDiff", "Pricediff", "change"])}
            percent={numberFrom(giftNifty, ["PerChange", "perchg", "percent"])}
            asOf={formatTradeTime(giftNifty?.TradeTime) ?? giftNiftyAsOf}
            isLive
          />
        </div>

        {indexes.map((index) => {
          const quote = quotesByCode[index.coCode];

          return (
            <div className="col-5 col-sm-3 col-md-3 col-xl" key={index.coCode}>
              <IndexCard
                href={index.href}
                label={index.label}
                last={numberFrom(quote, [
                  "Last",
                  "last",
                  "close_price",
                  "Close",
                  "Price",
                  "price",
                ])}
                change={numberFrom(quote, [
                  "PriceDiff",
                  "Pricediff",
                  "netchg",
                  "change",
                  "diff",
                ])}
                percent={numberFrom(quote, [
                  "Change",
                  "perchg",
                  "pChange",
                  "chng",
                  "percent",
                ])}
                points={oneDayCharts[index.coCode] ?? []}
              />
            </div>
          );
        })}

      </div>
    </section>
  );
}

function IndexCard({
  href,
  label,
  last,
  change,
  percent,
  points,
  asOf,
  isLive = false,
}) {
  const [isPressed, setIsPressed] = useState(false);
  const tone = toneClass(change);

  return (
    <Link
      href={href}
      prefetch={false}
      className={`index-card${isLive ? " index-card--live" : ""} d-flex flex-column justify-content-between h-100 rounded-2 border px-2 py-1 text-decoration-none${
        isPressed ? " opacity-75" : ""
      }`}
      aria-label={`View ${label}`}
      onPointerDown={() => setIsPressed(true)}
      onPointerUp={() => setIsPressed(false)}
      onPointerLeave={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
    >
      {/* TOP ROW: label | price */}
      <div className="d-flex align-items-center justify-content-between gap-2">
        <span className="index-card-label text-uppercase text-truncate">
          {label}
        </span>
        <span className="index-card-value fw-bold text-nowrap">
          {formatNumber(last)}
        </span>
      </div>

      {/* MIDDLE ROW: arrow | change */}
      <div className="d-flex align-items-center justify-content-between gap-2 my-1">
        <span className={`index-card-arrow fw-bold ${tone}`} aria-hidden="true">
          {change < 0 ? "▼" : change > 0 ? "▲" : "●"}
        </span>
        <span className={`index-card-change text-nowrap text-truncate ${tone}`}>
          {formatSigned(change)} ({formatSigned(percent)}%)
        </span>
      </div>

      {/* BOTTOM ROW: chart, or the trade time when there is no chart */}
      {points ? (
        <div className="index-card-chart mt-1">
          <MiniReturnChart
            points={points}
            change={change}
            last={last}
            label={`${label} one-day return chart`}
          />
        </div>
      ) : (
        <div className="index-card-date text-truncate mt-1" title={asOf}>
          {asOf || "--"}
        </div>
      )}
    </Link>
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

const indexFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

function formatNumber(value) {
  return Number.isFinite(value)
    ? indexFormatter.format(value)
    : "--";
}

function formatSigned(value) {
  return Number.isFinite(value)
    ? `${value > 0 ? "+" : ""}${formatNumber(value)}`
    : "--";
}

function toneClass(value) {
  return value > 0
    ? "index-card-up"
    : value < 0
      ? "index-card-down"
      : "index-card-flat";
}
