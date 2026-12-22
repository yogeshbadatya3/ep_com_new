"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Chart from "chart.js/auto";

export default function ShareholdingSection({ patternRows, rows, symbol }) {
  const data = useMemo(
    () => buildShareholdingData(rows, patternRows),
    [rows, patternRows],
  );

  if (!data.items.length) {
    return null;
  }

  const colors = [
    "#fd7e14",
    "#20c997",
    "#6f86ff",
    "#8b98a9",
    "#ffc107",
    "#0dcaf0",
    "#6c757d",
  ];
  return (
    <section className="mt-3 mt-lg-4" id="share-holdings">
      <article className="border rounded-3 bg-body overflow-hidden">
        <div className="row g-0">
          {/* Shareholding Pattern */}
          <div className="col-12 col-lg-6">
            <div className="p-3 h-100">
              <h2 className="h6 fw-bold mb-3 text-body-emphasis">
                {symbol || "Stock"} Shareholding Pattern
              </h2>

              <div className="row align-items-center g-3">
                {/* Donut Chart */}
                {/* Donut Chart */}
                <div className="col-12 col-sm-5">
                  {/* Mobile - Bigger */}
                  <div
                    className="d-sm-none mx-auto position-relative rounded-circle"
                    style={{
                      width: 150,
                      height: 150,
                      background: `conic-gradient(
        ${data.items
          .map((item, index) => {
            const previousTotal = data.items
              .slice(0, index)
              .reduce((sum, current) => sum + Number(current.value || 0), 0);

            const currentTotal = previousTotal + Number(item.value || 0);

            return `${colors[index % colors.length]}
              ${previousTotal}% ${currentTotal}%`;
          })
          .join(",")}
      )`,
                    }}
                  >
                    <div
                      className="position-absolute top-50 start-50 translate-middle rounded-circle bg-body"
                      style={{
                        width: 105,
                        height: 105,
                      }}
                    />
                  </div>

                  {/* Tablet / Desktop - Current Size */}
                  <div
                    className="d-none d-sm-block mx-auto position-relative rounded-circle"
                    style={{
                      width: 115,
                      height: 115,
                      background: `conic-gradient(
        ${data.items
          .map((item, index) => {
            const previousTotal = data.items
              .slice(0, index)
              .reduce((sum, current) => sum + Number(current.value || 0), 0);

            const currentTotal = previousTotal + Number(item.value || 0);

            return `${colors[index % colors.length]}
              ${previousTotal}% ${currentTotal}%`;
          })
          .join(",")}
      )`,
                    }}
                  >
                    <div
                      className="position-absolute top-50 start-50 translate-middle rounded-circle bg-body"
                      style={{
                        width: 82,
                        height: 82,
                      }}
                    />
                  </div>
                </div>

                {/* Legend */}
                <div className="col-12 col-sm-7">
                  <div className="d-grid">
                    {data.items.map((item, index) => (
                      <div
                        key={`${item.label}-${index}`}
                        className="d-flex align-items-center justify-content-between gap-2 py-2"
                      >
                        <div
                          className="d-flex align-items-center gap-2 overflow-hidden"
                          style={{ minWidth: 0 }}
                        >
                          <span
                            className="rounded-circle flex-shrink-0"
                            style={{
                              width: 8,
                              height: 8,
                              backgroundColor: colors[index % colors.length],
                            }}
                          />

                          <span
                            className="text-secondary text-truncate"
                            style={{ fontSize: 12 }}
                          >
                            {item.label}
                          </span>
                        </div>

                        <span
                          className="text-body flex-shrink-0"
                          style={{ fontSize: 12 }}
                        >
                          {formatShareholdingPercent(item.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Shareholding History */}
          <div className="col-12 col-lg-6">
            <div className="p-3 h-100 border-start">
              <h2 className="h6 fw-bold mb-3 text-body-emphasis">
                {symbol || "Stock"} Shareholding History
              </h2>

              <div className="w-100">
                <ShareholdingChart data={data} />
              </div>
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}

function ShareholdingChart({ data }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const themeVersion = useChartThemeVersion();

  useEffect(() => {
    if (!canvasRef.current) {
      return undefined;
    }

    const theme = getChartThemeColors();

    chartRef.current?.destroy();
    chartRef.current = new Chart(canvasRef.current, {
      type: "bar",
      data: {
        labels: [data.period || "Latest"],
        datasets: [
          {
            label: "Promoters",
            data: [data.promoters],
            backgroundColor: "#435fc5",
          },
          {
            label: "Non Promoters",
            data: [data.nonPromoters],
            backgroundColor: "#5ac9ea",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { boxWidth: 28, color: theme.text },
            position: "top",
          },
          tooltip: {
            callbacks: {
              label(context) {
                return `${context.dataset.label}: ${formatShareholdingPercent(
                  context.parsed.y ?? context.parsed,
                )}`;
              },
            },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: theme.text } },
          y: {
            beginAtZero: true,
            max: 100,
            grid: { color: theme.grid },
            ticks: { color: theme.text },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data, themeVersion]);

  return (
    <div style={{ height: 260, minWidth: 320, position: "relative" }}>
      <canvas aria-label="Shareholding history chart" ref={canvasRef} />
    </div>
  );
}

function useChartThemeVersion() {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setVersion((current) => current + 1);
    });

    observer.observe(document.documentElement, {
      attributeFilter: ["data-theme", "data-bs-theme"],
      attributes: true,
    });

    return () => observer.disconnect();
  }, []);

  return version;
}

function getChartThemeColors() {
  if (typeof window === "undefined") {
    return {
      grid: "rgba(108, 117, 125, 0.22)",
      text: "#6c757d",
    };
  }

  const styles = window.getComputedStyle(document.documentElement);
  const isDark =
    document.documentElement.dataset.theme === "dark" ||
    document.documentElement.dataset.bsTheme === "dark";
  const pageMuted = styles.getPropertyValue("--muted").trim();

  return {
    grid:
      (isDark && "rgba(191, 204, 218, 0.14)") ||
      styles.getPropertyValue("--bs-border-color-translucent").trim() ||
      "rgba(108, 117, 125, 0.22)",
    text:
      (isDark && pageMuted) ||
      styles.getPropertyValue("--bs-secondary-color").trim() ||
      "#6c757d",
  };
}

function buildShareholdingData(rows, patternRows) {
  const latest = (Array.isArray(rows) ? rows : [])
    .slice()
    .sort((a, b) => Number(b.yearmonth) - Number(a.yearmonth))[0];
  const latestPattern = (Array.isArray(patternRows) ? patternRows : [])
    .slice()
    .sort((a, b) => Number(b.yearmonth) - Number(a.yearmonth))[0];
  const source = latest || latestPattern;

  if (!source) {
    return { items: [], nonPromoters: 0, period: "", promoters: 0 };
  }

  const promoters = getPercent(source, ["Total of Promoter"]);
  const mutualFund = getPercent(source, ["Mutual Funds / UTI"]);
  const fiis = getPercent(source, ["Foreign Institutional Investors"]);
  const nonInstitution = getPercent(source, ["Non Promoter (Non-Institution)"]);
  const insurance = getPercent(source, ["Insurance Companies"]);
  const custodians = getPercent(source, [
    "Custodians(Against Depository Receipts)",
  ]);
  const nonPromoters = getPercent(source, ["Total Non Promoter"]);
  const knownOther =
    mutualFund + fiis + nonInstitution + insurance + custodians;
  const otherParties = Math.max(0, nonPromoters - knownOther);

  return {
    items: [
      { label: "Promoters", value: promoters },
      { label: "Mutual Fund", value: mutualFund },
      { label: "FIIs", value: fiis },
      { label: "Non Institution", value: nonInstitution },
      { label: "Insurance Companies", value: insurance },
      { label: "Custodians", value: custodians },
      { label: "Other Parties", value: otherParties },
    ],
    nonPromoters,
    period: formatShareholdingPeriod(source.yearmonth),
    promoters,
  };
}

function getShareholdingItems(source) {
  const promoters = getPercent(source, ["Total of Promoter"]);
  const mutualFund = getPercent(source, ["Mutual Funds / UTI"]);
  const fiis = getPercent(source, ["Foreign Institutional Investors"]);
  const nonInstitution = getPercent(source, ["Non Promoter (Non-Institution)"]);
  const insurance = getPercent(source, ["Insurance Companies"]);
  const custodians = getPercent(source, [
    "Custodians(Against Depository Receipts)",
  ]);
  const nonPromoters = getPercent(source, ["Total Non Promoter"]);
  const knownOther =
    mutualFund + fiis + nonInstitution + insurance + custodians;
  const otherParties = Math.max(0, nonPromoters - knownOther);

  return [
    { label: "Promoters", value: promoters },
    { label: "Mutual Fund", value: mutualFund },
    { label: "FIIs", value: fiis },
    { label: "Non Institution", value: nonInstitution },
    { label: "Insurance Companies", value: insurance },
    { label: "Custodians", value: custodians },
    { label: "Other Parties", value: otherParties },
  ];
}

function getPercent(row, labels) {
  const lookup = buildNormalizedLookup(row);

  for (const label of labels) {
    const normalizedLabel = normalizeShareholdingKey(label);
    const value = Number(
      lookup[`${normalizedLabel} 2`] ??
        lookup[`${normalizedLabel}2`] ??
        lookup[normalizedLabel],
    );

    if (Number.isFinite(value)) {
      return value;
    }
  }

  return 0;
}

function buildNormalizedLookup(row) {
  return Object.entries(row || {}).reduce((lookup, [key, value]) => {
    lookup[normalizeShareholdingKey(key)] = value;
    return lookup;
  }, {});
}

function normalizeShareholdingKey(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .replace(/\s+([1-4])$/g, " $1")
    .trim();
}

function formatShareholdingPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return `${number.toFixed(2)}%`;
}

function formatShareholdingPeriod(value) {
  const text = String(value || "");
  const year = text.slice(0, 4);
  const month = Number(text.slice(4, 6));
  const monthName = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sept",
    "Oct",
    "Nov",
    "Dec",
  ][month - 1];

  return monthName && year ? `${monthName} ${year}` : "";
}
