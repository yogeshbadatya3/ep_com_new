"use client";

import { useState } from "react";
import Link from "next/link";

export function formatTradeTime(tradeTime) {
  if (!tradeTime) return null;

  try {
    let date;
    // CMOTS sends IST time as "MM/DD/YYYY hh:mm:ss AM/PM".
    const match =
      typeof tradeTime === "string" &&
      tradeTime.match(
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?/i,
      );

    if (match) {
      const [, first, second, yyyy, hh = "0", min = "0", ss = "0", period] =
        match;
      // Fall back to day-first when the first part cannot be a month.
      const [mm, dd] = Number(first) > 12 ? [second, first] : [first, second];
      let hours = Number(hh) % 12;

      if (!period) hours = Number(hh);
      else if (period.toUpperCase() === "PM") hours += 12;

      const pad = (value) => String(value).padStart(2, "0");

      date = new Date(
        `${yyyy}-${pad(mm)}-${pad(dd)}T${pad(hours)}:${pad(min)}:${pad(ss)}+05:30`,
      );
    } else {
      date = new Date(tradeTime);
    }

    if (isNaN(date.getTime())) return null;

    const formatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).formatToParts(date);

    const part = (type) => formatted.find((item) => item.type === type)?.value;

    return `${part("day")} ${part("month")}, ${part("year")}, ${part(
      "hour",
    )}:${part("minute")} ${part("dayPeriod")?.toUpperCase()}`;
  } catch {
    return null;
  }
}

export function GiftNiftyWidget({ gift, asOf }) {
  const [isPressed, setIsPressed] = useState(false);

  if (!gift) {
    return null;
  }

  const price = Number(gift.Price);
  const change = Number(gift.PriceDiff);
  const percent = Number(gift.PerChange);

  const isPositive = change > 0;
  const isNegative = change < 0;

  const colorClass = isNegative
    ? "text-danger"
    : isPositive
      ? "text-success"
      : "text-secondary";

  const arrowChar = isNegative ? "▼" : isPositive ? "▲" : "●";

  const formatNumber = (val) =>
    Number.isFinite(val)
      ? new Intl.NumberFormat("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(val)
      : "--";

  const formatSigned = (val) =>
    Number.isFinite(val) ? `${val > 0 ? "+" : ""}${formatNumber(val)}` : "--";

  // Display the trade date/time instead of NSE International.
  const updatedLabel = formatTradeTime(gift.TradeTime) ?? asOf ?? "--";

  return (
    <Link
      href="/giftnifty"
      className={`text-decoration-none d-block w-100${
        isPressed ? " opacity-75" : ""
      }`}
      aria-label="View Gift Nifty Live"
      onPointerDown={() => setIsPressed(true)}
      onPointerUp={() => setIsPressed(false)}
      onPointerLeave={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
    >
      <div
        className="border rounded-0 px-2 py-1 overflow-hidden w-100 d-flex flex-column justify-content-between rounded-3"
        style={{ minHeight: "74px" }}
      >
        {/* ROW 1: Logo, title and price */}
        <div className="d-flex align-items-center w-100">
          {/* Logo */}
          <div className="flex-shrink-0 pe-2 me-2 border-end">
            <img
              src="/images/markets/gift-nifty/gift-nifty.webp"
              alt="GIFT Nifty"
              width="40"
              height="40"
              className="d-block object-fit-contain"
            />
          </div>

          {/* Gift Nifty Live */}
          <div className="flex-grow-1 min-w-0">
            <p className="fw-normal small mb-0 text-body-emphasis text-nowrap">
              Gift Nifty
              <span className="ms-1">
                Live
                <i className="fa-solid fa-chevron-right ms-1 fa-xs text-muted" />
              </span>
            </p>
          </div>

          {/* Price */}
          <div className="flex-shrink-0 ms-2">
            <p className="fw-bold small mb-0 text-body-emphasis text-nowrap">
              {formatNumber(price)}
            </p>
          </div>
        </div>

        {/* ROW 2: Trade date/time and price change */}
        <div className="d-flex align-items-center justify-content-between w-100 mt-1">
          {/* Date and time on the left */}
          <small>
            <p
              className="text-body-emphasis small mb-0 text-truncate flex-grow-1"
              title={updatedLabel}
            >
              <small>{updatedLabel}</small>
            </p>
          </small>

          {/* Change on the right */}
          <p
            className={`${colorClass} fw-semibold small mb-0 text-nowrap flex-shrink-0 ms-2`}
          >
            {arrowChar}{" "}
            <small>
              {formatSigned(change)} (
              {Number.isFinite(percent) ? Math.abs(percent).toFixed(2) : "--"}%)
            </small>
          </p>
        </div>
      </div>
    </Link>
  );
}
