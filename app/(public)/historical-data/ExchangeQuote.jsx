"use client";

import { useEffect, useState } from "react";
import { ChevronsUpDown } from "lucide-react";

export default function ExchangeQuote({
  companyName,
  symbol,
  slug,
  sector,
  bseCode,
  availableExchange,
  nse,
  bse,
}) {
  const [exchange, setExchange] = useState(availableExchange || "nse");

  // const [mounted, setMounted] = useState(false);

  // useEffect(() => {
  //   setMounted(true);
  // }, []);

  useEffect(() => {
    if (availableExchange) {
      setExchange(availableExchange);
    }
  }, [availableExchange]);

  const data = exchange === "nse" ? nse : bse;

  const exchangeName = exchange.toUpperCase();

  const otherExchange =
    exchange === "nse"
      ? hasUsableExchangeData(bse)
        ? "bse"
        : null
      : hasUsableExchangeData(nse)
        ? "nse"
        : null;

  if (!data || !hasUsableExchangeData(data)) {
    return (
      <div className="border rounded-0 p-3">
        <div className="d-flex justify-content-between align-items-center">
          <span className="fw-semibold">{companyName}</span>

          <button
            type="button"
            className="btn btn-sm btn-light border d-none"
            onClick={() => setExchange(exchange === "nse" ? "bse" : "nse")}
          >
            {symbol} · {exchangeName}
          </button>
        </div>

        <span className="text-secondary">
          {exchangeName} data is currently unavailable.
        </span>
      </div>
    );
  }

  const price = data.Price ?? data.price;

  const change = data.PriceDiff ?? data.Pricediff;

  const changePercent = data.change;

  const previousClose = data.Oldprice ?? data.OldPrice;

  const open = data.open_Price ?? data.Open_Price;

  const volume = data.Volume;
  const low = data.Low_Price;
  const high = data.High_Price;
  const weekLow = data.LO_52_WK;
  const weekHigh = data.HI_52_WK;

  const isPositive = Number(change) >= 0;

  return (
    <div
      data-bs-theme="dark"
      className="rounded-0 text-body-emphasis overflow-hidden"
      style={{
        backgroundColor: "#132655",
      }}
    >
      <div className="row g-0 align-items-stretch">
        {/* =========================
        LEFT SIDE - PRICE + METRICS
        ========================= */}
        <div className="col-12 col-md-7">
          {/* Company Information */}
          <div className="p-3 pb-2">
            <div className="d-flex justify-content-between gap-2 mb-3">
              <h2 className="fs-3 fw-normal lh-sm mb-0 text-body-emphasis">
                {companyName}
              </h2>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2 small text-body-secondary">
              {/* Current Exchange */}
              {exchange === "nse" && symbol ? (
                <span className="d-inline-flex align-items-center gap-1">
                  {otherExchange ? (
                    <button
                      type="button"
                      className="btn btn-sm p-0 border-0 bg-transparent text-body-secondary"
                      onClick={() => setExchange(otherExchange)}
                      title="Switch to BSE"
                      aria-label="Switch to BSE"
                    >
                      <ChevronsUpDown size={14} aria-hidden="true" />
                    </button>
                  ) : null}

                  <span>
                    NSE :<span className="ms-1">{symbol}</span>
                  </span>
                </span>
              ) : null}

              {exchange === "bse" && bseCode ? (
                <span className="d-inline-flex align-items-center gap-1">
                  {otherExchange ? (
                    <button
                      type="button"
                      className="btn btn-sm p-0 border-0 bg-transparent text-body-secondary"
                      onClick={() => setExchange(otherExchange)}
                      title="Switch to NSE"
                      aria-label="Switch to NSE"
                    >
                      <ChevronsUpDown size={14} aria-hidden="true" />
                    </button>
                  ) : null}

                  <span>
                    BSE :<span className="ms-1">{bseCode}</span>
                  </span>
                </span>
              ) : null}

              {sector ? (
                <span>
                  Sector :<span className="ms-1">{sector}</span>
                </span>
              ) : null}
            </div>
          </div>

          {/* Price Header */}
          <div className="p-3 pt-2">
            <div className="d-flex flex-wrap align-items-end gap-2">
              <span className="fs-2 fw-bold lh-1 text-body-emphasis">
                {formatNumber(price)}
              </span>

              <span
                className={
                  isPositive ? "text-success fs-6" : "text-danger fs-6"
                }
              >
                {isPositive ? "+" : ""}
                {formatNumber(change)}
                {" ("}
                {isPositive ? "+" : ""}
                {formatNumber(changePercent)}
                {"%)"}
              </span>
            </div>

            <small className="d-block small text-body-secondary mt-1">
              {/* {mounted ? formatTime(data.Upd_Time) : "—"} */}
              {formatTime(data.Upd_Time)}
            </small>
          </div>

          {/* =========================
          METRICS
          ========================= */}
          <div className="border-top border-secondary border-opacity-50">
            {/* First row: 3 metrics */}
            <div className="row g-0">
              {/* Open Price */}
              <div className="col-4">
                <div className="h-100 ps-3 py-2">
                  <small
                    className="d-block text-body-secondary fw-normal mb-1"
                    style={{ letterSpacing: "1.2px" }}
                  >
                    <small>OPEN</small>
                  </small>

                  <p className="d-block text-body-emphasis text-break mb-0">
                    {formatNumber(open)}
                  </p>
                </div>
              </div>

              {/* Previous Close */}
              <div className="col-4">
                <div className="h-100 ps-3 py-2 border-start border-secondary border-opacity-50">
                  <small
                    className="d-block text-body-secondary fw-normal mb-1"
                    style={{ letterSpacing: "1.2px" }}
                  >
                    <small>PREV. CLOSE</small>
                  </small>

                  <p className="d-block text-body-emphasis text-break mb-0">
                    {formatNumber(previousClose)}
                  </p>
                </div>
              </div>

              {/* Volume */}
              <div className="col-4">
                <div className="h-100 ps-3 py-2 border-start border-secondary border-opacity-50">
                  <small
                    className="d-block text-body-secondary fw-normal mb-1"
                    style={{ letterSpacing: "1.2px" }}
                  >
                    <small>VOLUME</small>
                  </small>

                  <p className="d-block text-body-emphasis text-break mb-0">
                    {formatVolume(volume)}
                  </p>
                </div>
              </div>
            </div>

            {/* Second row: 2 metrics */}
            <div className="row g-0 border-top border-secondary border-opacity-50">
              {/* Today's Low / High */}
              <div className="col-6">
                <div className="h-100 ps-3 py-2">
                  <small
                    className="d-block text-body-secondary fw-normal mb-1"
                    style={{ letterSpacing: "1.2px" }}
                  >
                    <small>TODAY'S RANGE</small>
                  </small>

                  <p className="d-block text-body-emphasis text-break mb-0">
                    {formatNumber(low)}
                    {" - "}
                    {formatNumber(high)}
                  </p>
                </div>
              </div>

              {/* 52 Week Low / High */}
              <div className="col-6">
                <div className="h-100 ps-3 py-2 border-start border-secondary border-opacity-50">
                  <small
                    className="d-block text-body-secondary fw-normal mb-1"
                    style={{ letterSpacing: "1.2px" }}
                  >
                    <small>52 WEEK RANGE</small>
                  </small>

                  <p className="d-block text-body-emphasis text-break mb-0">
                    {formatNumber(weekLow)}
                    {" - "}
                    {formatNumber(weekHigh)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* =========================
        RIGHT SIDE - RATING
        ========================= */}
        <div className="col-12 col-md-5 border-start border-secondary border-opacity-50">
          {/* Mobile divider */}
          <div className="d-md-none border-top border-secondary border-opacity-50" />

          <div className="h-100 d-flex align-items-center justify-content-center p-3 p-md-4">
            <div className="text-center">
              {/* Label */}
              <div className="small text-body-secondary mb-2">
                <span className="text-uppercase">
                  Check <strong className="text-body-emphasis">{symbol}</strong>{" "}
                  Fundamental & Technical Rating
                </span>
              </div>

              {/* Button */}
              <a
                href={`/share-price/${slug}`}
                className="btn btn-sm btn-light rounded-2 px-4 py-2 fw-semibold text-primary"
              >
                View Now
                <i className="fa-solid fa-arrow-right ms-2" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function hasUsableExchangeData(data) {
  if (!data) {
    return false;
  }

  const price = data.Price ?? data.price;

  return price !== null && price !== undefined && price !== "";
}

function formatNumber(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return String(value);
  }

  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(number);
}

function formatVolume(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return String(value);
  }

  return new Intl.NumberFormat("en-IN").format(number);
}

function formatTime(value) {
  if (!value) {
    return "—";
  }

  let date;

  if (
    value.includes("Z") ||
    value.includes("+") ||
    /-\d{2}:\d{2}$/.test(value)
  ) {
    date = new Date(value);
  } else {
    date = new Date(`${value}+05:30`);
  }

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const day = parts.find((part) => part.type === "day")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const hour = parts.find((part) => part.type === "hour")?.value;
  const minute = parts.find((part) => part.type === "minute")?.value;

  return `${day} ${month}, ${hour}:${minute}`;
}
