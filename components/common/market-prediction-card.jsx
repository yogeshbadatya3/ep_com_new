"use client";

import Link from "next/link";
import { use, useMemo } from "react";

const marketIndices = [
  { key: "NIFTY", label: "Nifty 50" },
  { key: "BANKNIFTY", label: "Bank Nifty" },
  { key: "SENSEX", label: "Sensex" },
];
const numberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function MarketPredictionCard({ predictionPromise }) {
  const records = use(predictionPromise);
  const predictions = useMemo(() => normalizePredictions(records), [records]);
  const { indexPredictions, updatedAt } = useMemo(() => {
    const predictionsByKey = new Map(
      predictions.map((prediction) => [prediction.key, prediction]),
    );
    const indexPredictions = marketIndices.flatMap((index) => {
      const prediction = predictionsByKey.get(index.key);
      return prediction ? [{ ...index, prediction }] : [];
    });

    return {
      indexPredictions,
      updatedAt: indexPredictions.find(({ prediction }) => prediction.updatedAt)
        ?.prediction.updatedAt,
    };
  }, [predictions]);

  return (
    <section
      className="overflow-hidden rounded-3 border bg-body"
      aria-label="Market prediction"
    >
      <header
        className="px-3 py-3 text-white"
        style={{ backgroundColor: "#102344" }}
      >
        <h2 className="h6 fw-bold mb-0">Market prediction</h2>
        <small className="small text-secondary small mb-0">
          {updatedAt
            ? `Last updated: ${formatUpdatedAt(updatedAt)}`
            : "Trend, support and resistance levels."}
        </small>
      </header>
      <div className="p-2">
        {indexPredictions.length ? (
          indexPredictions.map(({ key, label, prediction }) => (
            <IndexPrediction key={key} label={label} prediction={prediction} />
          ))
        ) : (
          <p className="small text-secondary my-3" role="status">
            Prediction data is temporarily unavailable.
          </p>
        )}

        <div className="text-center pt-2">
          <Link
            href="/prediction"
            className="small fw-semibold text-primary text-decoration-none"
          >
            View full prediction
          </Link>
        </div>
      </div>
    </section>
  );
}

function IndexPrediction({ label, prediction }) {
  const current = toNumber(prediction.price);
  const first = toNumber(prediction.rangeLow);
  const second = toNumber(prediction.rangeHigh);
  const low =
    Number.isFinite(first) && Number.isFinite(second)
      ? Math.min(first, second)
      : first;
  const high =
    Number.isFinite(first) && Number.isFinite(second)
      ? Math.max(first, second)
      : second;
  const marker =
    Number.isFinite(current) && Number.isFinite(low) && high > low
      ? Math.min(100, Math.max(0, ((current - low) / (high - low)) * 100))
      : 50;

  return (
    <div className="rounded-3 bg-primary bg-opacity-10 px-3 py-1   mb-2">
      <div className="d-flex flex-nowrap align-items-center justify-content-between gap-2 small text-primary-emphasis">
        <span className="text-nowrap">{label} tentative range</span>
        <strong className="fs-6 text-body-emphasis text-nowrap">
          {formatNumber(prediction.price)}
        </strong>
      </div>
      <div className="d-flex align-items-center gap-2 my-2 small fw-semibold text-body-emphasis">
        <span className="text-nowrap">{formatNumber(low)}</span>
        <div className="position-relative flex-grow-1" style={{ height: 16, minWidth: 0 }}>
        <span
          className="position-absolute start-0 w-100 rounded-pill bg-secondary-subtle"
          style={{ top: "50%", height: 4, transform: "translateY(-50%)" }}
        />
        <span
          className="position-absolute top-50 bg-dark shadow-sm"
          style={{
            left: `${marker}%`,
            width: 12,
            height: 12,
            clipPath: "polygon(50% 100%, 0 0, 100% 0)",
            transform: "translate(-50%, -50%)",
          }}
          aria-hidden="true"
        />
        </div>
        <span className="text-nowrap">{formatNumber(high)}</span>
      </div>
    </div>
  );
}

function normalizePredictions(value) {
  const source = Array.isArray(value)
    ? value
    : Array.isArray(value?.data)
      ? value.data
      : [];
  const records = source.flatMap((record) =>
    Array.isArray(record?.dataList) ? record.dataList : [record],
  );

  return records
    .map((raw) => {
      const key = String(
        raw?.symbol ?? raw?.Symbol ?? raw?.indexName ?? raw?.name ?? "",
      ).toUpperCase();
      return {
        key,
        price: raw?.price ?? raw?.ltp ?? raw?.close,
        rangeLow: raw?.startPrice ?? raw?.rangeLow,
        rangeHigh: raw?.endPrice ?? raw?.rangeHigh,
        updatedAt: raw?.updatedAt ?? raw?.UpdatedAt ?? raw?.updated_at,
      };
    })
    .filter((item) => marketIndices.some((index) => index.key === item.key));
}

function isPresent(value) {
  return value !== undefined && value !== null && value !== "";
}

function toNumber(value) {
  if (!isPresent(value)) return NaN;
  const number = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(number) ? number : NaN;
}

function formatNumber(value) {
  const number = toNumber(value);
  return Number.isFinite(number)
    ? numberFormatter.format(Math.round(number))
    : "—";
}

function formatUpdatedAt(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
}
