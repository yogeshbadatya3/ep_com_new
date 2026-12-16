"use client";

import { useMemo, useState } from "react";

export default function StockReturnCalculator({ rows, symbol }) {
  /* =====================================================
     PREPARE PRICE DATA
  ===================================================== */

  const priceRows = useMemo(
    () =>
      (Array.isArray(rows) ? rows : [])
        .map((row) => ({
          ...row,
          price: row?.price ?? row?.priceValue,
        }))
        .filter(
          (row) =>
            row?.dateValue &&
            Number.isFinite(Number(row.price)),
        )
        .sort(
          (a, b) =>
            new Date(a.dateValue) - new Date(b.dateValue),
        ),
    [rows],
  );

  /* =====================================================
     STATES
  ===================================================== */

  const [invested, setInvested] = useState(100000);

  const [dateIndex, setDateIndex] = useState(
    Math.max(0, priceRows.length - 1),
  );

  /* =====================================================
     DAILY RETURN DATA
  ===================================================== */

  const dailyReturns = useMemo(() => {
    if (!priceRows.length) {
      return [];
    }

    return priceRows
      .map((row, index) => {
        const currentPrice = Number(row.price);

        const previousPrice =
          index > 0
            ? Number(priceRows[index - 1]?.price)
            : null;

        let returnPercent = 0;

        if (
          previousPrice !== null &&
          Number.isFinite(previousPrice) &&
          previousPrice !== 0
        ) {
          returnPercent =
            ((currentPrice - previousPrice) /
              previousPrice) *
            100;
        }

        return {
          ...row,
          returnPercent,
        };
      })
      // Latest date first
      .reverse();
  }, [priceRows]);

  /* =====================================================
     EMPTY STATE
  ===================================================== */

  if (!priceRows.length) {
    return (
      <div className="border rounded-3 bg-body p-4 text-center text-secondary">
        Return calculator data is currently unavailable.
      </div>
    );
  }

  /* =====================================================
     CALCULATOR VALUES
  ===================================================== */

  const safeDateIndex = Math.min(
    dateIndex,
    priceRows.length - 1,
  );

  const latest = priceRows[priceRows.length - 1];

  const selected = priceRows[safeDateIndex];

  const startPrice = Number(selected.price);

  const latestPrice = Number(latest.price);

  const currentValue =
    startPrice > 0 && Number.isFinite(latestPrice)
      ? (Number(invested) / startPrice) * latestPrice
      : Number(invested);

  /* =====================================================
     UI
  ===================================================== */

  return (
    <div className="d-grid gap-2 gap-lg-3">
      {/* =========================
          CALCULATOR RANGE
      ========================== */}

      <div>
        <CalculatorRange
          label="Invested"
          value={formatCurrencyNoDecimal(invested)}
          min={10000}
          max={1000000}
          step={10000}
          valueRaw={invested}
          onChange={(value) =>
            setInvested(Number(value))
          }
        />

        <CalculatorRange
          label={formatReturnDate(selected.dateValue)}
          value={formatCurrency(selected.price)}
          min={0}
          max={Math.max(0, priceRows.length - 1)}
          step={1}
          valueRaw={safeDateIndex}
          onChange={(value) =>
            setDateIndex(Number(value))
          }
        />
      </div>

      {/* =========================
          INVESTMENT RESULT
      ========================== */}

      <div className="border rounded-3 p-3 w-100">
        <p className="small text-secondary text-center mb-2">
          <strong className="text-body-emphasis">
            {formatCurrencyNoDecimal(invested)}
          </strong>{" "}
          invested in {symbol || "Stock"} on{" "}
          <strong className="text-body-emphasis">
            {formatReturnDate(selected.dateValue)}
          </strong>{" "}
          is now{" "}
          <strong className="text-body-emphasis">
            {formatCurrencyNoDecimal(currentValue)}
          </strong>
        </p>

        <div className="d-flex align-items-center justify-content-center gap-3">
          <strong className="fs-6 fw-bold text-body-emphasis text-nowrap">
            {formatCurrencyNoDecimal(invested)}
          </strong>

          <i
            className="fa-solid fa-arrow-right text-secondary flex-shrink-0"
            aria-hidden="true"
          />

          <strong className="fs-6 fw-bold text-body-emphasis text-nowrap">
            {formatCurrencyNoDecimal(currentValue)}
          </strong>
        </div>
      </div>

      {/* =========================
          15 DAY RETURN STRIP
      ========================== */}

      {/* <DailyReturnStrip data={dailyReturns} /> */}
    </div>
  );
}

/* =====================================================
   CALCULATOR RANGE COMPONENT
===================================================== */

function CalculatorRange({
  label,
  value,
  min,
  max,
  step,
  valueRaw,
  onChange,
}) {
  return (
    <div className="mb-3">
      <div className="d-flex justify-content-between gap-2 mb-1">
        <span className="small text-secondary">
          {label}
        </span>

        <strong className="small fw-normal text-nowrap">
          {value}
        </strong>
      </div>

      <input
        className="form-range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={valueRaw}
        onChange={(event) =>
          onChange(event.target.value)
        }
        aria-label={label}
      />
    </div>
  );
}

/* =====================================================
   SCROLLABLE DAILY RETURN STRIP
===================================================== */



/* =====================================================
   RETURN BACKGROUND COLOR
===================================================== */

function getReturnBackgroundClass(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "bg-body-secondary text-body";
  }

  // Strong positive return
  if (number >= 2) {
    return "bg-success text-dark";
  }

  // Normal positive return
  if (number > 0) {
    return "bg-success-subtle text-dark";
  }

  // Strong negative return
  if (number <= -2) {
    return "bg-danger text-dark";
  }

  // Normal negative return
  if (number < 0) {
    return "bg-danger-subtle text-dark";
  }

  // 0% return
  return "bg-body-secondary text-dark";
}

/* =====================================================
   CURRENCY FORMAT
===================================================== */

function formatCurrency(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return `Rs. ${number.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/* =====================================================
   CURRENCY WITHOUT DECIMAL
===================================================== */

function formatCurrencyNoDecimal(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return `Rs ${number.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
}

/* =====================================================
   PRICE ONLY
===================================================== */

function formatPriceOnly(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return number.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/* =====================================================
   CALCULATOR DATE
   Example: 20-Aug-2026
===================================================== */

function formatReturnDate(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date
    .toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(/ /g, "-");
}

/* =====================================================
   SHORT DATE
   Example: 20 Aug
===================================================== */

function formatShortDate(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

/* =====================================================
   RETURN %
===================================================== */

function formatReturnPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0.00%";
  }

  return `${number.toFixed(2)}%`;
}
