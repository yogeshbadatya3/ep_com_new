"use client";

import { useState } from "react";

const LOCKED_BLUR_STYLE = { filter: "blur(5px)", opacity: 0.8 };

export default function RatingBreakdownTabs({
  fundamental,
  technical,
  locked = false,
}) {
  const [activeTab, setActiveTab] = useState(
    fundamental?.rows?.length ? "fundamental" : "technical",
  );

  const tabs = [
    {
      id: "fundamental",
      label: "Fundamental",
      subtitle: "Business Quality & Valuation",
      title: "Fundamental Breakdown",
      data: fundamental,
    },
    {
      id: "technical",
      label: "Technical",
      subtitle: "Trend, Momentum & Positionin",
      title: "Technical Breakdown",
      data: technical,
    },
  ].filter((tab) => tab.data?.rows?.length);

  const active = tabs.find((tab) => tab.id === activeTab) || tabs[0];

  if (!tabs.length) {
    return null;
  }

  return (
    <div className="border rounded-3 bg-body overflow-hidden">
      <div className="d-none d-lg-block">
        <div className="row g-0">
          {tabs.map((tab, index) => (
            <div
              className="col-lg-6"
              key={tab.id}
            >
              <div className={`h-100${index === 0 ? " border-end" : ""}`}>
                <RatingBreakdownCard
                  subtitle={tab.subtitle}
                  title={tab.title}
                  data={tab.data}
                  locked={locked}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="d-lg-none">
        <div className="px-3 pt-3">
          <div
            className="nav d-flex flex-nowrap gap-3 overflow-x-auto overflow-y-hidden mb-0 border-bottom rounded-top hide-scrollbar"
            role="tablist"
            aria-label="Rating breakdown"
          >
            {tabs.map((tab) => {
              const isActive = tab.id === active.id;

              return (
                <button
                  aria-selected={isActive}
                  className={`nav-link flex-fill text-center text-nowrap rounded-0 px-0 py-2 bg-transparent fs-6 fw-semibold ${
                    isActive
                      ? "active text-primary border-0 border-bottom border-primary border-2"
                      : "text-body-emphasis border-0"
                  }`}
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  role="tab"
                  type="button"
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
        <div role="tabpanel">
          <RatingBreakdownCard
            subtitle={active.subtitle}
            title={active.title}
            data={active.data}
            locked={locked}
          />
        </div>
      </div>
    </div>
  );
}

function RatingBreakdownCard({ title, subtitle, data, locked = false }) {
  const meta = ratingMeta(data.rating);
  const blurStyle = locked ? LOCKED_BLUR_STYLE : undefined;

  return (
<article className="h-100 p-3">
  <div className="d-flex align-items-start justify-content-between gap-3 mb-3">
    <div className="overflow-hidden">
      <h3 className="fs-6 fw-semibold mb-1 text-body-emphasis">
        {title}
      </h3>

      <p className="small text-secondary mb-0">
        {subtitle}
      </p>
    </div>

    <div className="text-end flex-shrink-0">
      <div className="d-flex align-items-baseline justify-content-end gap-1">
        <span
          className="fs-4 fw-semibold lh-1 text-body-emphasis"
          style={blurStyle}
        >
          {locked ? "0.00" : formatCompactRating(data.rating)}
        </span>

        <span className="small text-secondary">/10</span>
      </div>

      <small
        className={`d-block mt-1 ${meta.className} ${locked ? "invisible" : ""}`}
      >
        {meta.label}
      </small>
    </div>
  </div>

  <div className="row row-cols-1 row-cols-sm-2 g-3">
    {data.rows.map((row) => (
      <div className="col" key={row.id || row.label}>
        <RatingBreakdownRow row={row} locked={locked} />
      </div>
    ))}
  </div>
</article>
  );
}

function RatingBreakdownRow({ row, locked = false }) {
  const status = getScoreStatus(row.score, row.max);
  const progressClass = status.className.replace("text-", "bg-");
  const percent = locked ? 0 : getScorePercent(row.score, row.max);
  const blurStyle = locked ? LOCKED_BLUR_STYLE : undefined;

  return (
    <div className="pb-3">
      <div className="d-flex align-items-start justify-content-between gap-3">
        <h4 className="small fw-normal mb-1 text-body-emphasis">{row.label}</h4>
        <div className="text-end flex-shrink-0 lh-sm">
          <strong className="small" style={blurStyle}>
            {locked
              ? "0 / 0"
              : `${formatPillarScore(row.score)} / ${formatPillarScore(row.max)}`}
          </strong>
        </div>
      </div>
      <div
        className="progress rounded-pill mt-1"
        style={{ height: 4, ...blurStyle }}
      >
        <div
          className={`progress-bar ${progressClass}`}
          style={{ width: `${percent}%` }}
          aria-valuenow={percent}
          aria-valuemin="0"
          aria-valuemax="100"
        />
      </div>
      <p
        className="d-block text-secondary mb-0 mt-1 lh-sm text-truncate small"
        style={blurStyle}
      >
        {locked ? "Sign in to view the detailed score" : row.desc}
      </p>
    </div>
  );
}

function getScorePercent(score, max) {
  const safeScore = Number(score);
  const safeMax = Number(max);

  if (
    !Number.isFinite(safeScore) ||
    !Number.isFinite(safeMax) ||
    safeMax <= 0
  ) {
    return 0;
  }

  return Math.max(0, Math.min(100, (safeScore / safeMax) * 100));
}

function getScoreStatus(score, max) {
  const percent = getScorePercent(score, max);

  if (percent >= 80) {
    return { label: "Excellent", className: "text-success" };
  }

  if (percent >= 60) {
    return { label: "Good", className: "text-primary" };
  }

  if (percent >= 40) {
    return { label: "Average", className: "text-warning" };
  }

  return { label: "Poor", className: "text-danger" };
}

function formatCompactRating(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return number.toFixed(2).replace(/\.?0+$/, "");
}

function formatPillarScore(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return Number.isInteger(number) ? String(number) : number.toFixed(1);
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
    label,
    className: ratingLegendClass(label.toLowerCase()),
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
