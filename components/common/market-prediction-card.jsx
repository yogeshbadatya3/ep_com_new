"use client";

import Link from "next/link";
import { use, useMemo, useState } from "react";

const indexTabs = [
  { key: "NIFTY", label: "Nifty 50", href: "/prediction/nifty-50" },
  { key: "BANKNIFTY", label: "Bank Nifty", href: "/prediction/banknifty" },
  { key: "SENSEX", label: "Sensex", href: "/prediction/sensex" },
];
const numberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function MarketPredictionCard({ predictionPromise }) {
  const [activeKey, setActiveKey] = useState("NIFTY");
  const records = use(predictionPromise);
  const predictions = useMemo(() => normalizePredictions(records), [records]);
  const prediction = predictions.find((item) => item.key === activeKey);
  const tab = indexTabs.find((item) => item.key === activeKey);

  return (
    <section
      className="overflow-hidden rounded-3 border bg-body"
      aria-label="Market prediction"
    >
      <header
        className="px-3 py-3 text-white"
        style={{ backgroundColor: "#102344" }}
      >
        <h2 className="h6 fw-bold mb-0">Market prediction today</h2>
        <p className="small text-white-50 mb-0">
          Trend, support and resistance levels.
        </p>
      </header>
      <nav
        className="nav d-flex flex-nowrap align-items-center gap-1 border-bottom px-2 py-2"
        role="tablist"
        aria-label="Select market index"
      >
        {indexTabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={activeKey === item.key}
            className={`flex-fill btn btn-sm rounded-3 px-1 py-1 text-wrap text-center lh-sm ${activeKey === item.key ? "fw-semibold text-white" : "border-0 text-body-secondary"}`}
            style={{
              fontSize: "0.75rem",
              ...(activeKey === item.key
                ? { backgroundColor: "#102344", borderColor: "#102344" }
                : {}),
            }}
            onClick={() => setActiveKey(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <div className="p-3">
        {prediction ? (
          <PredictionDetails prediction={prediction} />
        ) : (
          <p className="small text-secondary my-3" role="status">
            Prediction data is temporarily unavailable.
          </p>
        )}

        <div className="text-center pt-2">
          <Link
            href={tab?.href || "/prediction"}
            className="small fw-semibold text-primary text-decoration-none"
          >
            View full prediction
          </Link>
        </div>
        {prediction?.updatedAt && (
          <p className="small text-secondary text-center mb-0 mt-1">
            Last updated: {formatUpdatedAt(prediction.updatedAt)}
          </p>
        )}
      </div>
    </section>
  );
}

function PredictionDetails({ prediction }) {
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
  const stop = formatNumber(prediction.stoploss);
  const supports = prediction.support.slice(0, 3);
  const resistances = prediction.resistance.slice(0, 3);

  return (
    <>
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <span className="fs-4 fw-bold text-body-emphasis">
          {formatNumber(prediction.price)}
        </span>
        <span
          className={`badge rounded-3 ${prediction.isPositive ? "bg-success-subtle text-success-emphasis" : "bg-danger-subtle text-danger-emphasis"}`}
        >
          {prediction.isPositive ? "▲ Positive" : "▼ Negative"}
        </span>
      </div>

      <div className="rounded-3 bg-primary bg-opacity-10 px-3 py-2 mb-3">
        <p className="small text-body-emphasis mb-1">
          {prediction.key} tentative range
        </p>
        <div className="position-relative border-top border-3 border-secondary-subtle my-2">
          <span
            className="position-absolute top-50 translate-middle rounded-circle border border-2 border-white bg-dark shadow-sm"
            style={{
              left: `${marker}%`,
              width: "14px",
              height: "14px",
              outline: "1px solid #102344",
            }}
            aria-hidden="true"
          />
        </div>
        <div className="d-flex justify-content-between small fw-semibold text-body-emphasis">
          <span>{formatNumber(low)}</span>
          <span>{formatNumber(high)}</span>
        </div>
      </div>

      {(supports.length > 0 || resistances.length > 0) && (
        <div className="small">
          <div className="row gx-2 border-bottom pb-1 text-secondary">
            <span className="col-3">Level</span>
            <span className="col-4 text-end">Support</span>
            <span className="col-5 text-end">Resistance</span>
          </div>
          {Array.from(
            { length: Math.max(supports.length, resistances.length) },
            (_, index) => (
              <div
                className="row gx-2 py-1 border-bottom text-body-emphasis"
                key={index}
              >
                <span className="col-3">{index + 1}</span>
                <span className="col-4 text-end">
                  {formatNumber(supports[index])}
                </span>
                <span className="col-5 text-end">
                  {formatNumber(resistances[index])}
                </span>
              </div>
            ),
          )}
        </div>
      )}

      <p className="small text-body-emphasis mt-2 mb-0">
        {prediction.isPositive ? "Holding long" : "Holding short"}: daily
        closing stoploss <strong>{stop}</strong>.
        <br />
        {prediction.isPositive
          ? "Fresh short below a close of"
          : "Fresh long above a close of"}{" "}
        <strong>{stop}</strong>.
      </p>
    </>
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
      const analysis = String(raw?.analysis ?? "").toLowerCase();
      const support = Array.isArray(raw?.support)
        ? raw.support.filter(isPresent)
        : [];
      const resistance = Array.isArray(raw?.resistance)
        ? raw.resistance.filter(isPresent)
        : [];
      return {
        key,
        price: raw?.price ?? raw?.ltp ?? raw?.close,
        isPositive: analysis.includes("positive") || analysis.includes("bull"),
        stoploss: raw?.reversalPoint ?? raw?.stoploss,
        support,
        resistance,
        rangeLow: raw?.startPrice ?? raw?.rangeLow,
        rangeHigh: raw?.endPrice ?? raw?.rangeHigh,
        updatedAt: raw?.updatedAt ?? raw?.UpdatedAt ?? raw?.updated_at,
      };
    })
    .filter((item) => indexTabs.some((tab) => tab.key === item.key));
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
