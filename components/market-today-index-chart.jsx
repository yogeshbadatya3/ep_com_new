"use client";

import Chart from "chart.js/auto";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

const ranges = [
  { label: "5D", days: 5 },
  { label: "1M", days: 22 },
  { label: "3M", days: 66 },
  { label: "1Y", days: 252 },
  { label: "All", days: 1260 },
];

const defaultRange = ranges[1];

export function MarketTodayIndexChart({ indices }) {
  const cleanIndices = useMemo(
    () => (indices || []).filter((index) => index.coCode && index.exchange),
    [indices],
  );
  const [activeKey, setActiveKey] = useState(cleanIndices[0]?.coCode || "");
  const [activeRange, setActiveRange] = useState(defaultRange);
  const [chartCache, setChartCache] = useState({});
  const [loadingKey, setLoadingKey] = useState("");
  const [errorKey, setErrorKey] = useState("");
  const activeIndex =
    cleanIndices.find((index) => index.coCode === activeKey) || cleanIndices[0];
  const cacheKey = activeIndex
    ? `${activeIndex.coCode}-${activeIndex.exchange}-${activeRange.days}`
    : "";
  const chartRows = chartCache[cacheKey] || [];
  const chartPoints = useMemo(
    () => mergeCurrentPoint(chartRows, activeIndex),
    [activeIndex, chartRows],
  );
  const stats = useMemo(() => getRangeStats(chartPoints), [chartPoints]);
  const rangeSummaries = useMemo(
    () => getRangeSummaries({ activeIndex, chartCache }),
    [activeIndex, chartCache],
  );
  const dayPosition = getDayPosition(activeIndex);

  useEffect(() => {
    if (!cleanIndices.length) {
      return;
    }

    setActiveKey((currentKey) =>
      cleanIndices.some((index) => index.coCode === currentKey)
        ? currentKey
        : cleanIndices[0].coCode,
    );
  }, [cleanIndices]);

  useEffect(() => {
    if (!activeIndex || chartCache[cacheKey]) {
      return;
    }

    const controller = new AbortController();
    setLoadingKey(cacheKey);
    setErrorKey("");

    fetch(
      `/api/indices/chart?coCode=${encodeURIComponent(activeIndex.coCode)}&exchange=${encodeURIComponent(activeIndex.exchange)}&days=${activeRange.days}`,
      { signal: controller.signal },
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error("Chart request failed");
        }

        return response.json();
      })
      .then((payload) => {
        setChartCache((cache) => ({
          ...cache,
          [cacheKey]: Array.isArray(payload.data) ? payload.data : [],
        }));
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setErrorKey(cacheKey);
        }
      })
      .finally(() => {
        setLoadingKey((currentKey) =>
          currentKey === cacheKey ? "" : currentKey,
        );
      });

    return () => controller.abort();
  }, [activeIndex, activeRange.days, cacheKey, chartCache]);

  if (!cleanIndices.length || !activeIndex) {
    return (
      <section className="border rounded-3 bg-body shadow-sm p-4 mb-4">
        <div className="text-center text-secondary py-4">
          Index data is unavailable right now.
        </div>
      </section>
    );
  }

  return (
    <section className="border rounded-3 overflow-hidden mb-4">
      <div className="market-tabs-scroll d-flex overflow-auto border-bottom border-secondary-subtle">
        {cleanIndices.map((index) => {
          const isActive = index.coCode === activeIndex.coCode;

          return (
            <button
              className="text-start bg-transparent  border px-3 py-2 flex-shrink-0"
              type="button"
              onClick={() => setActiveKey(index.coCode)}
              aria-pressed={isActive}
              key={`${index.exchange}-${index.coCode}`}
            >
              <span
                className={`d-block small  ${isActive ? "text-body-emphasis fw-bold" : "text-secondary"}`}
              >
                {index.displayName || index.name}
              </span>
            </button>
          );
        })}
        <Link
          className="d-inline-flex align-items-center gap-2 justify-content-center small fw-bold text-primary text-decoration-none text-uppercase px-3 py-2 flex-shrink-0 ms-auto"
          style={{ minWidth: "120px", minHeight: "40px" }}
          href="/indices"
        >
          View All
          <i className="fa-solid fa-chevron-right" aria-hidden="true" />
        </Link>
      </div>

      <div className="">
        <div className="row g-0">
          <div className="col-lg-4">
            <div className="p-3 border-end h-100">
              <div className="d-flex align-items-end gap-2 mb-3 pb-3 border-bottom">
                <div>
                  <strong className="d-block fs-3 text-body-emphasis">
                    {formatNumber(activeIndex.last)}
                  </strong>
                </div>
                <div className="text-end small d-flex gap-2">
                  <ChangeText value={activeIndex.change} />
                  <span
                    className={`${trendClass(activeIndex.percent)} d-block fw-semibold`}
                  >
                    {formatPercent(activeIndex.percent)}
                  </span>
                </div>
              </div>
              <DayRange index={activeIndex} position={dayPosition} />
              <div className="row g-3 justify-content-between mt-1">
                <div className="col-6">
                  <span className="d-block text-secondary">Open</span>
                  <strong>{formatNumber(activeIndex.open)}</strong>
                </div>
                <div className="col-6">
                  <div className="text-end">
                    <span className="d-block text-secondary ">
                      Previous Close
                    </span>
                    <strong className="">
                      {formatNumber(activeIndex.previousClose)}
                    </strong>
                  </div>
                </div>
                <div className="col-12">
                  <span className="d-block text-secondary">
                    Selected Chart Range
                  </span>
                  <strong className="">
                    {formatNumber(stats.low)} - {formatNumber(stats.high)}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-8">
            <div className="position-relative py-4 ps-md-3 ps-0">
              {loadingKey === cacheKey ? (
                <div
                  className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-dark bg-opacity-75 text-secondary fw-bold"
                  style={{ zIndex: 2 }}
                >
                  Loading chart...
                </div>
              ) : null}
              {errorKey === cacheKey ? (
                <div
                  className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-dark bg-opacity-75 text-danger fw-bold"
                  style={{ zIndex: 2 }}
                >
                  Chart data is unavailable right now.
                </div>
              ) : null}
              <MarketLineChart points={chartPoints} />
            </div>
            <div className="d-flex justify-content-center flex-wrap align-items-center gap-2 py-3">
              {ranges.map((range) => (
                <button
                  className={`btn btn-sm fw-semibold border d-inline-flex align-items-center justify-content-center gap-1 ${
                    range.days === activeRange.days ? "text-dark" : ""
                  }`}
                  style={{ minWidth: "78px" }}
                  type="button"
                  onClick={() => setActiveRange(range)}
                  key={range.label}
                >
                  <span>{range.label}</span>
                  {rangeSummaries[range.days] ? (
                    <small
                      className={trendClass(
                        rangeSummaries[range.days].changePercent,
                      )}
                    >
                      {formatPercent(rangeSummaries[range.days].changePercent)}
                    </small>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function DayRange({ index, position }) {
  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h3 className="h6 fw-bold mb-0 ">Day's High/Low</h3>
      </div>
      <div
        className="position-relative rounded-pill"
        style={{
          height: "6px",
          background:
            "linear-gradient(90deg, #f15c68 0%, #c0ae92 51%, #06ad8f 100%)",
        }}
      >
        <span
          className="position-absolute"
          style={{
            top: "-13px",
            left: `${position}%`,
            width: 0,
            height: 0,
            borderLeft: "6px solid transparent",
            borderRight: "6px solid transparent",
            borderTop: "10px solid #c7cbd1",
            transform: "translateX(-50%)",
          }}
        />
      </div>
      <div className="d-flex align-items-start justify-content-between mt-3">
        <div>
          <strong className="d-block text-danger">
            {formatNumber(index.low)}
          </strong>
          <small className="text-secondary">Low</small>
        </div>
        <div className="text-end">
          <strong className="d-block text-success">
            {formatNumber(index.high)}
          </strong>
          <small className="text-secondary">High</small>
        </div>
      </div>
    </div>
  );
}

function MarketLineChart({ points }) {
  const canvasRef = useRef(null);
  const chartData = useMemo(() => getLineChartData(points), [points]);

  useEffect(() => {
    if (!chartData || !canvasRef.current) {
      return undefined;
    }

    const lineColor = chartData.positive ? "#22c7a9" : "#f26f73";
    const chart = new Chart(canvasRef.current, {
      type: "line",
      data: {
        labels: chartData.labels,
        datasets: [
          {
            label: "Price",
            data: chartData.values,
            borderColor: lineColor,
            backgroundColor: chartData.positive
              ? "rgba(34, 199, 169, 0.16)"
              : "rgba(242, 111, 115, 0.16)",
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 3,
            tension: 0.28,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          intersect: false,
          mode: "index",
        },
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            callbacks: {
              label(context) {
                return `Price: ${formatNumber(context.parsed.y)}`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: {
              display: false,
            },
            ticks: {
              autoSkip: true,
              maxRotation: 0,
              minRotation: 0,
            },
          },
          y: {
            grid: {
              color: "rgba(108, 117, 125, 0.18)",
            },
            ticks: {
              callback(value) {
                return formatAxisPrice(value);
              },
            },
          },
        },
      },
    });

    return () => chart.destroy();
  }, [chartData]);

  if (!chartData) {
    return (
      <div
        className="d-flex align-items-center justify-content-center text-secondary fw-bold border border-secondary-subtle rounded-2"
        style={{ minHeight: "244px" }}
      >
        Not enough chart data for this range.
      </div>
    );
  }

  return (
    <div
      className="position-relative"
      role="img"
      aria-label={`${chartData.firstLabel} to ${chartData.lastLabel} index price chart`}
      style={{ height: 244 }}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}

function QuoteMetric({ label, tone = "", value }) {
  return (
    <div className="col-6">
      <span className="d-block text-secondary">{label}</span>
      <strong className={`d-block mt-1 ${tone || ""}`}>{value}</strong>
    </div>
  );
}

function ChangeText({ value }) {
  const numericValue = Number(value);
  const iconClassName =
    Number.isFinite(numericValue) && numericValue !== 0
      ? `fa-solid ${numericValue > 0 ? "fa-caret-up" : "fa-caret-down"}`
      : "";

  return (
    <span
      className={`d-inline-flex align-items-center gap-1 ${trendClass(value)} fw-semibold text-nowrap`}
    >
      {iconClassName ? (
        <i className={iconClassName} aria-hidden="true" />
      ) : null}
      {formatSignedNumber(value)}
    </span>
  );
}

function mergeCurrentPoint(rows, activeIndex) {
  const sortedRows = [...rows]
    .filter((row) => row?.date && Number.isFinite(Number(row.price)))
    .sort((a, b) => new Date(a.date).valueOf() - new Date(b.date).valueOf());

  if (!activeIndex?.updatedAt || !Number.isFinite(Number(activeIndex.last))) {
    return sortedRows;
  }

  const currentDateKey = dateKey(activeIndex.updatedAt);
  const lastRow = sortedRows[sortedRows.length - 1];

  if (lastRow && dateKey(lastRow.date) === currentDateKey) {
    return sortedRows.map((row, index) =>
      index === sortedRows.length - 1
        ? { ...row, price: activeIndex.last, current: true }
        : row,
    );
  }

  return [
    ...sortedRows,
    {
      date: activeIndex.updatedAt,
      price: activeIndex.last,
      volume: null,
      open: activeIndex.open,
      high: activeIndex.high,
      low: activeIndex.low,
      current: true,
    },
  ];
}

function getLineChartData(points) {
  if (points.length < 2) {
    return null;
  }

  const cleanPoints = points
    .map((point) => ({
      date: point.date,
      price: Number(point.price),
    }))
    .filter((point) => point.date && Number.isFinite(point.price));

  if (cleanPoints.length < 2) {
    return null;
  }

  const first = cleanPoints[0];
  const last = cleanPoints[cleanPoints.length - 1];

  return {
    positive: last.price >= first.price,
    labels: cleanPoints.map((point) => formatShortDate(point.date)),
    values: cleanPoints.map((point) => point.price),
    firstLabel: formatShortDate(first.date),
    lastLabel: formatShortDate(last.date),
  };
}

function getRangeSummaries({ activeIndex, chartCache }) {
  if (!activeIndex) {
    return {};
  }

  return ranges.reduce((summaries, range) => {
    const cacheKey = `${activeIndex.coCode}-${activeIndex.exchange}-${range.days}`;
    const rows = chartCache[cacheKey];

    if (rows) {
      summaries[range.days] = getRangeStats(
        mergeCurrentPoint(rows, activeIndex),
      );
    }

    return summaries;
  }, {});
}

function getRangeStats(points) {
  if (!points.length) {
    return {
      avgVolume: null,
      change: null,
      changePercent: null,
      high: null,
      low: null,
    };
  }

  const first = points[0];
  const last = points[points.length - 1];
  const prices = points.map((point) => Number(point.price));
  const volumes = points
    .map((point) => Number(point.volume))
    .filter((value) => Number.isFinite(value) && value > 0);
  const change = Number(last.price) - Number(first.price);

  return {
    avgVolume: volumes.length
      ? volumes.reduce((total, value) => total + value, 0) / volumes.length
      : null,
    change,
    changePercent: Number(first.price)
      ? (change / Number(first.price)) * 100
      : null,
    high: Math.max(...prices),
    low: Math.min(...prices),
  };
}

function getDayPosition(index) {
  const low = Number(index?.low);
  const high = Number(index?.high);
  const last = Number(index?.last);

  if (
    !Number.isFinite(low) ||
    !Number.isFinite(high) ||
    !Number.isFinite(last) ||
    high === low
  ) {
    return 50;
  }

  return Math.min(100, Math.max(0, ((last - low) / (high - low)) * 100));
}

function formatNumber(value, options = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "--";
  }

  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
    ...options,
  }).format(Number(value));
}

function formatSignedNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "--";
  }

  const numericValue = Number(value);
  return `${numericValue > 0 ? "+" : ""}${formatNumber(numericValue)}`;
}

function formatPercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "--";
  }

  return `${formatSignedNumber(value)}%`;
}

function formatAxisPrice(value) {
  return formatNumber(value, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatShortDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.valueOf())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function trendClass(value) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue === 0) {
    return "text-secondary";
  }

  return numericValue > 0 ? "text-success" : "text-danger";
}

function dateKey(value) {
  const date = new Date(value);

  if (Number.isNaN(date.valueOf())) {
    return String(value || "");
  }

  return date.toISOString().slice(0, 10);
}
