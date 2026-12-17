"use client";

import { useState } from "react";

// Each row is [date, price], in ascending date order.
export default function StockReturnCalculator({ rows, symbol }) {
  const [invested, setInvested] = useState(100000);

  const [dateIndex, setDateIndex] = useState(
    Math.max(0, rows.length - 1),
  );

  if (!rows.length) {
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
    rows.length - 1,
  );

  const [, latestPrice] = rows[rows.length - 1];
  const [selectedDate, startPrice] = rows[safeDateIndex];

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
          label={formatReturnDate(selectedDate)}
          value={formatCurrency(startPrice)}
          min={0}
          max={Math.max(0, rows.length - 1)}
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
            {formatReturnDate(selectedDate)}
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
