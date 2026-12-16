"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { CommonTable } from "../../../components/CommonTable";
import InfoPopover from "../../../components/InfoPopover";
import FirebaseTest from "../../../components/FirebaseTest";
import { StickySidebar } from "../../../components/common/sticky-sidebar";
import { getBreadcrumbs } from "../../../lib/page-data";
import FiiDiiSidebar from "./fii-dii-sidebar";

const defaultPeriod = getDefaultPeriod();
const defaultYear = defaultPeriod.year;
const defaultMonth = String(defaultPeriod.month).padStart(2, "0");
const pageBreadcrumbs = getBreadcrumbs("/fii-dii-data");
const monthOptions = [
  ["01", "January"],
  ["02", "February"],
  ["03", "March"],
  ["04", "April"],
  ["05", "May"],
  ["06", "June"],
  ["07", "July"],
  ["08", "August"],
  ["09", "September"],
  ["10", "October"],
  ["11", "November"],
  ["12", "December"],
];
const yearOptions = Array.from({ length: 5 }, (_, index) =>
  String(defaultYear - index),
);
const tabs = ["Cash", "F&O", "FII Sebi"];
const tabTypes = {
  Cash: "cash",
  "F&O": "fno",
  "FII Sebi": "sebi",
};
const fiiDiiFaqs = [
  [
    "What is FII & DII trading activity?",
    "It tracks the buying and selling by Foreign Institutional Investors (FIIs) and Domestic Institutional Investors (DIIs) in Indian markets.",
  ],
  [
    "Why does FII & DII data matter?",
    "Institutional fund flows impact market trends, with FII buying driving rallies and selling causing corrections.",
  ],
  [
    "How do traders use FII & DII data?",
    "Traders analyse net inflows and outflows to identify trends, spot opportunities, and make informed market decisions.",
  ],
  [
    "How does DII activity affect the market?",
    "DIIs often counterbalance FII movements, providing stability by buying when FIIs sell and vice versa.",
  ],
];

export default function FiiDiiDataPageClient({
  initialRows = [],
  initialPeriod,
  fetchActivity,
  description,
}) {
  const initialSelectedYear = String(initialPeriod?.year || defaultYear);
  const initialSelectedMonth = normalizeMonth(
    initialPeriod?.month || defaultMonth,
  );
  const [selectedYear, setSelectedYear] = useState(initialSelectedYear);
  const [selectedMonth, setSelectedMonth] = useState(initialSelectedMonth);
  const [selectedTab, setSelectedTab] = useState(tabs[0]);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [liveRows, setLiveRows] = useState(initialRows);
  const [isFetching, setIsFetching] = useState(false);
  const requestIdRef = useRef(0);
  const selectedType = tabTypes[selectedTab];
  const lastRequestedQueryRef = useRef(
    `${initialSelectedYear}-${initialSelectedMonth}-${selectedType}`,
  );
  const hasApiData = liveRows.length > 0;
  const tableColumns = useMemo(
    () => getTableColumns(selectedTab),
    [selectedTab],
  );
  const mobileTableColumns = useMemo(
    () => getMobileTableColumns(tableColumns),
    [tableColumns],
  );
  const tableHeaderGroups = useMemo(() => getTableHeaderGroups(), []);
  const chartSeries = useMemo(() => getChartSeries(selectedTab), [selectedTab]);
  const activityRows = useMemo(
    () => toActivityRows(liveRows, tableColumns),
    [liveRows, tableColumns],
  );
  const apiChartData = useMemo(
    () => toChartData(liveRows, selectedTab),
    [liveRows, selectedTab],
  );
  const latestDailyRow = useMemo(
    () => getLatestDailyActivityRow(liveRows),
    [liveRows],
  );
  const lastUpdated = isFetching
    ? "Loading..."
    : hasApiData
      ? formatLastUpdated(getLatestActivityRow(liveRows))
      : "No live data";

  useEffect(() => {
    if (typeof fetchActivity !== "function") {
      return undefined;
    }

    const queryKey = `${selectedYear}-${selectedMonth}-${selectedType}`;

    if (lastRequestedQueryRef.current === queryKey) {
      return undefined;
    }

    lastRequestedQueryRef.current = queryKey;

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setIsFetching(true);

    fetchActivity({
      year: selectedYear,
      month: selectedMonth,
      type: selectedType,
    })
      .then((result) => {
        if (requestIdRef.current === requestId) {
          const activity = normalizeActivityResult(result);
          setLiveRows(activity.rows);

          if (activity.period) {
            const nextYear = String(activity.period.year);
            const nextMonth = normalizeMonth(activity.period.month);

            lastRequestedQueryRef.current = `${nextYear}-${nextMonth}-${selectedType}`;
            setSelectedYear(nextYear);
            setSelectedMonth(nextMonth);
          }
        }
      })
      .catch(() => {
        if (requestIdRef.current === requestId) {
          setLiveRows([]);
        }
      })
      .finally(() => {
        if (requestIdRef.current === requestId) {
          setIsFetching(false);
        }
      });

    return undefined;
  }, [fetchActivity, selectedMonth, selectedType, selectedYear]);

  return (
    <main id="main-content" className="fii-dii-page">
      <BootstrapPageShell>
        <div className="row g-4 align-items-start seo-layout fii-dii-page">
          <div className="col-xl-9">
            <Breadcrumbs breadcrumbs={pageBreadcrumbs} />
            <div className="g-4">
              <div className=" d-flex flex-column flex-md-row align-items-start justify-content-between gap-3 gap-md-4 mb-4">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <h1 className="fs-3 fw-bold lh-sm mb-0 text-body-emphasis">
                      FII & DII Activity
                    </h1>
                    <InfoPopover description={description} />
                  </div>
                  <p className="small d-flex align-items-center gap-1 mt-1 mb-0 text-secondary">
                    <small>
                      Last Updated At:{" "}
                      <span className="text-secondary">{lastUpdated}</span>
                    </small>
                  </p>
                </div>
                <div
                  className="d-flex flex-wrap gap-2 flex-shrink-0 mt-0"
                  aria-label="Chart period filters"
                >
                  <select
                    className="form-select form-select-sm w-auto bg-body-tertiary border-secondary-subtle text-body shadow-none"
                    value={selectedYear}
                    aria-label="Year"
                    onChange={(event) => setSelectedYear(event.target.value)}
                  >
                    {yearOptions.map((option) => (
                      <option value={option} key={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <select
                    className="form-select form-select-sm w-auto bg-body-tertiary border-secondary-subtle text-body shadow-none"
                    value={selectedMonth}
                    aria-label="Month"
                    onChange={(event) => setSelectedMonth(event.target.value)}
                  >
                    {monthOptions.map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <FiiDiiSummaryCards row={latestDailyRow} tab={selectedTab} />

              <FiiDiiActivityChart
                title="FII & DII Activity"
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                yearOptions={yearOptions}
                monthOptions={monthOptions}
                onPeriodChange={({ year: nextYear, month: nextMonth }) => {
                  setSelectedYear(nextYear);
                  setSelectedMonth(nextMonth);
                }}
                tabs={tabs}
                activeTab={selectedTab}
                onTabChange={setSelectedTab}
                series={chartSeries}
                data={apiChartData}
                showFilters={false}
              />

              <div className="mt-4">
                <FirebaseTest topic="fii-dii" title="FII DII Alerts" />
              </div>

              {!hasApiData ? (
                <p className="small text-secondary mt-3 mb-0">
                  Live data is unavailable right now.
                </p>
              ) : null}

              <div
                className="fii-data-table mt-4"
                aria-label="FII DII daily activity table"
              >
                <CommonTable
                  columns={tableColumns}
                  mobileColumns={mobileTableColumns}
                  headerGroups={tableHeaderGroups}
                  data={activityRows}
                  caption="FII and DII buying, selling and net cash market activity data"
                  emptyTitle="No Live Data Available"
                  emptyMessage="Please check again later."
                  rowClassName={(row) =>
                    row.summary ? "table-light fw-semibold" : ""
                  }
                  itemLabel="records"
                  pagination={false}
                  pageSize={25}
                  pageSizeOptions={[25, 50, 100]}
                  paginationResetKey={`${selectedTab}-${selectedYear}-${selectedMonth}`}
                  tableStyle={{
                    minWidth: getTableMinWidth(selectedTab, tableColumns),
                  }}
                  containerClassName="rounded-3 bg-body border-0 border-bottom"
                  tableClassName="small"
                />
              </div>

              <FiiDiiContent
                openFaqIndex={openFaqIndex}
                onFaqToggle={setOpenFaqIndex}
              />
            </div>
          </div>
          <div className="col-xl-3 sticky-top" style={{ top: "1rem" }}>
            <FiiDiiSidebar />
          </div>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

function FiiDiiSummaryCards({ row, tab }) {
  const summaryValues = getSummaryValues(row, tab);
  const combinedNet =
    summaryValues.first.value === null || summaryValues.second.value === null
      ? null
      : summaryValues.first.value + summaryValues.second.value;
  const cards = [
    summaryValues.first,
    summaryValues.second,
    { label: summaryValues.combinedLabel, value: combinedNet },
    {
      label: "Latest Data Date",
      date: row?.date ? formatDate(row.date) : "—",
    },
  ];

  return (
    <div className="row g-2 mb-3" aria-label="FII and DII activity summary">
      {cards.map((card) => {
        const isPositive = card.value > 0;
        const valueClass =
          card.value === null
            ? "text-body-emphasis"
            : isPositive
              ? "text-success"
              : card.value < 0
                ? "text-danger"
                : "text-body-emphasis";

        return (
          <div className="col-6 col-lg-3" key={card.label}>
            <article className="h-100 border-0 bg-secondary bg-opacity-10 p-3">
              <div className={`fs-5 fw-bold lh-sm mb-1 ${valueClass}`}>
                {card.date ?? formatSignedSummaryAmount(card.value)}
              </div>
              <p className="mb-0 text-body-emphasis">{card.label}</p>
            </article>
          </div>
        );
      })}
    </div>
  );
}

function getSummaryValues(row, tab) {
  if (tab === "F&O") {
    const indexNet = sumAvailableValues(
      row?.fiiIndexFutNet,
      row?.fiiIndexOptNet,
    );
    const stockNet = sumAvailableValues(
      row?.fiiStockFutNet,
      row?.fiiStockOptNet,
    );
    return {
      first: { label: "Index F&O Net", value: indexNet },
      second: { label: "Stock F&O Net", value: stockNet },
      combinedLabel: "Combined F&O Net",
    };
  }

  if (tab === "FII Sebi") {
    return {
      first: { label: "Equity Net", value: toFiniteNumber(row?.equityNet) },
      second: { label: "Debt Net", value: toFiniteNumber(row?.debtNet) },
      combinedLabel: "Combined Net Flow",
    };
  }

  return {
    first: { label: "FII Net Activity", value: toFiniteNumber(row?.fiiNet) },
    second: { label: "DII Net Activity", value: toFiniteNumber(row?.diiNet) },
    combinedLabel: "Combined Net Flow",
  };
}

function sumAvailableValues(...values) {
  const numbers = values.map(toFiniteNumber).filter((value) => value !== null);
  return numbers.length ? numbers.reduce((sum, value) => sum + value, 0) : null;
}

function FiiDiiActivityChart({
  title,
  selectedYear,
  selectedMonth,
  yearOptions,
  monthOptions,
  onPeriodChange,
  tabs,
  activeTab,
  onTabChange,
  series,
  data,
  showFilters = true,
}) {
  const selectedTab = activeTab || tabs[0];
  const currentData = data || [];
  const hasData = currentData.length > 0;
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const [isCompactChart, setIsCompactChart] = useState(false);
  const barSizing = useMemo(
    () => getChartBarSizing(currentData.length, isCompactChart),
    [currentData.length, isCompactChart],
  );
  const chartHeight = isCompactChart ? 300 : 320;
  const chartData = useMemo(
    () => ({
      labels: currentData.map((item) => item.label),
      datasets: series.map((serie) => ({
        label: serie.label,
        data: currentData.map((item) => {
          const value = Number(item[serie.key]);
          return Number.isFinite(value) ? value : 0;
        }),
        backgroundColor: getSeriesColor(serie),
        borderColor: getSeriesColor(serie),
        borderRadius: isCompactChart ? 2 : 3,
        borderSkipped: false,
        ...barSizing,
      })),
    }),
    [barSizing, currentData, isCompactChart, series],
  );

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const mediaQuery = window.matchMedia("(max-width: 575px)");
    const updateChartDensity = () => {
      setIsCompactChart(mediaQuery.matches);
    };

    updateChartDensity();

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", updateChartDensity);

      return () => {
        mediaQuery.removeEventListener("change", updateChartDensity);
      };
    }

    mediaQuery.addListener(updateChartDensity);

    return () => {
      mediaQuery.removeListener(updateChartDensity);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !hasData || !canvasRef.current) {
      return undefined;
    }

    let isActive = true;
    const loadChart = () => {
      import("chart.js/auto").then(({ default: Chart }) => {
        if (!isActive || !canvasRef.current) {
          return;
        }

        chartRef.current?.destroy();
        chartRef.current = new Chart(canvasRef.current, {
          type: "bar",
          data: chartData,
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
              padding: {
                left: 0,
                right: isCompactChart ? 2 : 6,
              },
            },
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
                    return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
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
                  maxTicksLimit: isCompactChart ? 5 : 12,
                  maxRotation: 0,
                  minRotation: 0,
                  font: {
                    size: isCompactChart ? 10 : 12,
                  },
                },
              },
              y: {
                beginAtZero: true,
                grid: {
                  color: "rgba(108, 117, 125, 0.18)",
                },
                ticks: {
                  maxTicksLimit: isCompactChart ? 6 : 8,
                  padding: isCompactChart ? 4 : 8,
                  font: {
                    size: isCompactChart ? 10 : 12,
                  },
                  callback(value) {
                    return formatTick(value, isCompactChart);
                  },
                },
              },
            },
          },
        });
      });
    };
    const scheduleIdleTask =
      typeof window.requestIdleCallback === "function"
        ? (callback) => window.requestIdleCallback(callback)
        : (callback) => window.setTimeout(callback, 1);
    const cancelIdleTask =
      typeof window.cancelIdleCallback === "function"
        ? (taskId) => window.cancelIdleCallback(taskId)
        : (taskId) => window.clearTimeout(taskId);
    const idleTaskId = scheduleIdleTask(loadChart);

    return () => {
      isActive = false;
      cancelIdleTask(idleTaskId);
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [chartData, hasData, isCompactChart]);

  return (
    <div className="mt-3 bg-transparent" aria-label={title}>
      {showFilters ? (
        <div className="d-flex justify-content-end mb-3">
          <div
            className="d-flex flex-wrap gap-2"
            aria-label="Chart period filters"
          >
            <select
              className="form-select form-select-sm w-auto bg-body-tertiary border-secondary-subtle text-body shadow-none"
              value={selectedYear}
              aria-label="Year"
              onChange={(event) =>
                onPeriodChange({
                  year: event.target.value,
                  month: selectedMonth,
                })
              }
            >
              {yearOptions.map((option) => (
                <option value={option} key={option}>
                  {option}
                </option>
              ))}
            </select>
            <select
              className="form-select form-select-sm w-auto bg-body-tertiary border-secondary-subtle text-body shadow-none"
              value={selectedMonth}
              aria-label="Month"
              onChange={(event) =>
                onPeriodChange({
                  year: selectedYear,
                  month: event.target.value,
                })
              }
            >
              {monthOptions.map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : null}

      <div
        className="nav d-inline-flex flex-nowrap gap-4 flex-grow-1 overflow-x-auto overflow-y-hidden mb-0 border-bottom rounded-top hide-scrollbar"
        role="tablist"
        aria-label="Activity segment"
      >
        {tabs.map((tab) => (
          <a
            className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 px-0 py-2 bg-transparent fs-6 ${
              tab === selectedTab
                ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
                : "text-body-emphasis border-0 fw-normal"
            }`}
            href={`#${getTabId(tab)}`}
            role="tab"
            aria-selected={tab === selectedTab}
            onClick={(event) => {
              event.preventDefault();
              onTabChange(tab);
            }}
            key={tab}
          >
            {tab}
          </a>
        ))}
      </div>

      <div className="p-2 pb-3 border border-light-subtle bg-body">
        <div
          className="d-flex justify-content-center flex-wrap gap-3 small text-secondary py-2"
          aria-label="Chart legend"
        >
          {series.map((serie) => (
            <span
              className="d-inline-flex align-items-center gap-1"
              key={serie.key}
            >
              <i
                className="d-inline-block rounded-circle"
                style={{
                  backgroundColor: getSeriesColor(serie),
                  height: 12,
                  width: 12,
                }}
                aria-hidden="true"
              />
              {serie.label}
            </span>
          ))}
        </div>

        {hasData ? (
          <div style={{ height: chartHeight }}>
            <canvas
              ref={canvasRef}
              aria-label={`${title} ${selectedTab} chart`}
              role="img"
            />
          </div>
        ) : (
          <div
            className="d-flex align-items-center justify-content-center small text-secondary fw-semibold"
            style={{ minHeight: chartHeight }}
          >
            No live data available.
          </div>
        )}
      </div>
    </div>
  );
}

function getChartBarSizing(pointCount, isCompact = false) {
  const count = Math.max(Number(pointCount) || 0, 1);

  if (isCompact) {
    if (count >= 24) {
      return {
        barPercentage: 0.72,
        barThickness: 4,
        categoryPercentage: 0.86,
        maxBarThickness: 4,
      };
    }

    if (count >= 18) {
      return {
        barPercentage: 0.72,
        barThickness: 5,
        categoryPercentage: 0.82,
        maxBarThickness: 5,
      };
    }

    if (count >= 12) {
      return {
        barPercentage: 0.72,
        barThickness: 6,
        categoryPercentage: 0.78,
        maxBarThickness: 6,
      };
    }

    return {
      barPercentage: 0.72,
      barThickness: 10,
      categoryPercentage: 0.66,
      maxBarThickness: 10,
    };
  }

  if (count >= 24) {
    return {
      barPercentage: 0.72,
      barThickness: 9,
      categoryPercentage: 0.72,
      maxBarThickness: 9,
    };
  }

  if (count >= 18) {
    return {
      barPercentage: 0.72,
      barThickness: 12,
      categoryPercentage: 0.72,
      maxBarThickness: 12,
    };
  }

  if (count >= 12) {
    return {
      barPercentage: 0.72,
      barThickness: 16,
      categoryPercentage: 0.72,
      maxBarThickness: 16,
    };
  }

  return {
    barPercentage: 0.7,
    barThickness: 24,
    categoryPercentage: 0.5,
    maxBarThickness: 24,
  };
}

function FiiDiiContent({ openFaqIndex, onFaqToggle }) {
  return (
    <>
      <div className="mt-4 mb-3">
        <a
          className="text-decoration-none fw-semibold"
          href="#fii-dii-interpretation"
        >
          How to interpret FII DII data?
        </a>
      </div>

      <div id="fii-dii-interpretation">
        <h2 className="fs-4 fw-bold my-3 text-body-emphasis">
          What is FII & DII Data?
        </h2>
        <p className="text-body-secondary">
          FII & DII data tracks how institutional investors—both foreign and
          domestic—buy and sell in the Indian stock market. These large players
          move huge amounts of capital, significantly influencing market trends.
        </p>
        <p className="text-body-secondary">
          <strong className="text-body-emphasis">
            FIIs (Foreign Institutional Investors):
          </strong>{" "}
          Global investment firms, such as mutual funds, hedge funds, and
          pension funds, that invest in Indian equities.
        </p>
        <p className="text-body-secondary">
          <strong className="text-body-emphasis">
            DIIs (Domestic Institutional Investors):
          </strong>{" "}
          Locally based institutions, including mutual funds, insurance
          companies, and banks, that deploy funds in Indian markets.
        </p>
        <p className="text-body-secondary">
          The NSE and BSE report this data daily after market hours, revealing
          the net buying or selling activity of FIIs and DIIs.
        </p>
      </div>

      <div>
        <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
          Why Does FII & DII activity data important?
        </h2>
        <p className="text-body-secondary">
          Institutional fund flows is a powerful force in the market, shaping
          short-term and long-term trends:
        </p>
        <p className="text-body-secondary">
          <strong className="text-body-emphasis">
            FII Buying → Markets Rally:
          </strong>{" "}
          More foreign capital inflows indicate strong bullish sentiment.
        </p>
        <p className="text-body-secondary">
          <strong className="text-body-emphasis">
            FII Selling → Markets Drop:
          </strong>{" "}
          Large outflows can trigger sharp corrections.
        </p>
        <p className="text-body-secondary">
          <strong className="text-body-emphasis">
            DII Activity → Market Stability:
          </strong>{" "}
          DIIs often counterbalance FIIs, buying when FIIs sell and vice versa,
          helping to stabilise volatility.
        </p>
        <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
          Real-World Example
        </h3>
        <p className="text-body-secondary">
          In March 2020, FIIs withdrew Rs 61,973 crore amid the COVID-19 panic,
          leading to a 20% crash in Sensex and Nifty. However, as FIIs returned
          as net buyers in the following months, the market rebounded to record
          highs, reflecting the impact of institutional investment flows.
        </p>
        <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
          How Traders Use FII & DII Data?
        </h3>
        <p className="text-body-secondary">
          For traders and investors, tracking institutional activity is key to
          understanding market sentiment and making informed decisions.
        </p>
        <p className="text-body-secondary">
          <strong className="text-body-emphasis">Identify Trends:</strong> Are
          FIIs buying aggressively? The market may stay bullish.
        </p>
        <p className="text-body-secondary">
          <strong className="text-body-emphasis">
            Spot Trading Opportunities:
          </strong>{" "}
          DII buying during a market dip could signal a rebound.
        </p>
        <p className="text-body-secondary">
          <strong className="text-body-emphasis">
            Make Data-Driven Decisions:
          </strong>{" "}
          Align trading strategies with institutional flows.
        </p>
        <p className="text-body-secondary">
          In the cash market, FII & DII transactions have a direct impact on
          stock prices. Positive net values signal buying pressure, while
          negative values indicate selling pressure. Staying updated on these
          trends helps in anticipating market movements and planning trades
          accordingly.
        </p>
      </div>

      <div>
        <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
          FII & DII Sentiment Analysis
        </h2>
        <div className="row g-4">
          <article className="col-md-4 d-flex gap-3">
            <span className="d-inline-flex align-items-start justify-content-center text-primary fs-4 flex-shrink-0">
              <i className="fa-solid fa-arrow-trend-up" aria-hidden="true" />
            </span>
            <div>
              <h3 className="fs-6 fw-bold mb-2 text-body-emphasis">
                Bullish Sentiment
              </h3>
              <p className="text-body-secondary mb-0">
                If the market is rising and FIIs and DIIs are net buyers, it
                confirms strong demand that could sustain the uptrend. This
                presents buying opportunities for investors.
              </p>
            </div>
          </article>
          <article className="col-md-4 d-flex gap-3">
            <span className="d-inline-flex align-items-start justify-content-center text-primary fs-4 flex-shrink-0">
              <i className="fa-solid fa-arrow-trend-down" aria-hidden="true" />
            </span>
            <div>
              <h3 className="fs-6 fw-bold mb-2 text-body-emphasis">
                Bearish Sentiment
              </h3>
              <p className="text-body-secondary mb-0">
                When FIIs and DIIs are net sellers, it signals a bearish
                sentiment. Large institutional outflows indicate low confidence
                in market conditions, often leading to downward trends.
              </p>
            </div>
          </article>
          <article className="col-md-4 d-flex gap-3">
            <span className="d-inline-flex align-items-start justify-content-center text-primary fs-4 flex-shrink-0">
              <i className="fa-solid fa-scale-balanced" aria-hidden="true" />
            </span>
            <div>
              <h3 className="fs-6 fw-bold mb-2 text-body-emphasis">
                Neutral Stance
              </h3>
              <p className="text-body-secondary mb-0">
                At times, FIIs and DIIs activities may be mixed, leading to a
                neutral market stance. This typically happens during
                consolidation phases when neither buying or selling dominates.
              </p>
            </div>
          </article>
        </div>
        <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
          Case Study: Historical Bullish Outcomes
        </h3>
        <p className="text-body-secondary">
          During 2020, FIIs were net buyers, pouring significant capital into
          Indian equities. This influx drove markets to record highs, reflecting
          robust growth expectations. Similarly, strong DII buying activity has
          historically supported bullish trends, particularly in emerging
          sectors or recovery phases.
        </p>
        <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
          Case Study: Historical Bearish Outcomes
        </h3>
        <p className="text-body-secondary">
          A prime example is the global financial crisis of 2008, when massive
          FII sell-offs resulted in severe market crashes. Similarly, high DII
          selling during economic or political instability has led to
          significant corrections in Indian equities.
        </p>
        <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
          Market Consolidation Discussion
        </h3>
        <p className="text-body-secondary">
          Neutral FII DII activity often indicates a wait-and-see approach by
          institutional investors, especially during periods of uncertainty,
          major policy announcements, or earnings seasons. During these phases,
          markets experience low volatility and sideways movement.
        </p>
      </div>

      <div>
        <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
          Frequently Asked Questions
        </h2>
        <div className="accordion accordion-flush">
          {fiiDiiFaqs.map(([question, answer], index) => (
            <div className="accordion-item" key={question}>
              <h3 className="accordion-header">
                <button
                  type="button"
                  className={`accordion-button text-body-emphasis shadow-none ${
                    openFaqIndex !== index ? "collapsed" : ""
                  }`}
                  onClick={() =>
                    onFaqToggle((currentIndex) =>
                      currentIndex === index ? -1 : index,
                    )
                  }
                  aria-expanded={openFaqIndex === index}
                >
                  {question}
                </button>
              </h3>
              {openFaqIndex === index ? (
                <div className="accordion-collapse show">
                  <p className="accordion-body mb-0 text-body-secondary">
                    {answer}
                  </p>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function SignedValue({ value }) {
  const textValue = String(value);
  const isNegative = textValue.startsWith("-") || textValue.startsWith("−");

  return (
    <span className={isNegative ? "text-danger" : "text-success"}>{value}</span>
  );
}

function getTableColumns(tab) {
  const dateColumn = {
    key: "date",
    title: "Date",
    headerClassName:
      "text-start text-uppercase text-secondary border-bottom px-3 py-2",
    cellClassName: "text-start text-nowrap border-bottom p-3",
    style: { minWidth: "132px", width: "132px" },
  };

  const mapAmountColumns = (columns) =>
    columns.map((column) => ({
      key: column.key,
      title: column.label,
      headerClassName:
        column.headerClassName ||
        "text-end text-uppercase text-secondary border-bottom px-3 py-2",
      cellClassName:
        column.cellClassName || "text-end text-nowrap border-bottom px-3 py-2",
      style:
        column.style ||
        (tab === "F&O"
          ? { minWidth: "160px", width: "160px" }
          : { minWidth: "118px", width: "118px" }),
      render: column.signed
        ? (row) => <SignedValue value={row[column.key]} />
        : undefined,
    }));

  if (tab === "F&O") {
    return [
      dateColumn,
      ...mapAmountColumns([
        { key: "fiiIndexFutPurchase", label: "Index Fut Buy" },
        { key: "fiiIndexFutSales", label: "Index Fut Sell" },
        { key: "fiiIndexFutNet", label: "Index Fut Net", signed: true },
        { key: "fiiIndexOptPurchase", label: "Index Opt Buy" },
        { key: "fiiIndexOptSales", label: "Index Opt Sell" },
        { key: "fiiIndexOptNet", label: "Index Opt Net", signed: true },
        { key: "fiiStockFutPurchase", label: "Stock Fut Buy" },
        { key: "fiiStockFutSales", label: "Stock Fut Sell" },
        { key: "fiiStockFutNet", label: "Stock Fut Net", signed: true },
        { key: "fiiStockOptPurchase", label: "Stock Opt Buy" },
        { key: "fiiStockOptSales", label: "Stock Opt Sell" },
        { key: "fiiStockOptNet", label: "Stock Opt Net", signed: true },
      ]),
    ];
  }

  if (tab === "FII Sebi") {
    return [
      dateColumn,
      ...mapAmountColumns([
        { key: "equityBuy", label: "Equity Buy" },
        { key: "equitySell", label: "Equity Sell" },
        { key: "equityNet", label: "Equity Net", signed: true },
        { key: "debtBuy", label: "Debt Buy" },
        { key: "debtSell", label: "Debt Sell" },
        { key: "debtNet", label: "Debt Net", signed: true },
      ]),
    ];
  }

  return [
    dateColumn,
    ...mapAmountColumns([
      {
        key: "fiiBuy",
        label: "FII Buy",
        headerClassName:
          "text-end text-uppercase text-secondary border-bottom px-3 py-2",
        cellClassName: "text-end text-nowrap border-bottom px-3 py-2",
        style: { minWidth: "122px", width: "122px" },
      },
      {
        key: "fiiSell",
        label: "FII Sell",
        headerClassName:
          "text-end text-uppercase text-secondary border-bottom px-3 py-2",
        cellClassName: "text-end text-nowrap border-bottom px-3 py-2",
        style: { minWidth: "122px", width: "122px" },
      },
      {
        key: "fiiNet",
        label: "FII Net",
        signed: true,
        headerClassName:
          "text-end text-uppercase text-secondary border-bottom px-3 py-2",
        cellClassName: "text-end text-nowrap border-bottom px-3 py-2",
        style: { minWidth: "130px", width: "130px" },
      },
      {
        key: "diiBuy",
        label: "DII Buy",
        headerClassName:
          "text-end text-uppercase text-secondary border-bottom px-3 py-2",
        cellClassName: "text-end text-nowrap border-bottom px-3 py-2",
        style: { minWidth: "122px", width: "122px" },
      },
      {
        key: "diiSell",
        label: "DII Sell",
        headerClassName:
          "text-end text-uppercase text-secondary border-bottom px-3 py-2",
        cellClassName: "text-end text-nowrap border-bottom px-3 py-2",
        style: { minWidth: "122px", width: "122px" },
      },
      {
        key: "diiNet",
        label: "DII Net",
        signed: true,
        headerClassName:
          "text-end text-uppercase text-secondary border-bottom px-3 py-2",
        cellClassName: "text-end text-nowrap border-bottom px-3 py-2",
        style: { minWidth: "130px", width: "130px" },
      },
    ]),
  ];
}

function getTableMinWidth(tab, columns) {
  const columnWidths = columns.reduce((total, column) => {
    const width = Number.parseInt(column.style?.minWidth, 10);
    return total + (Number.isFinite(width) ? width : 118);
  }, 0);

  return `${Math.max(760, columnWidths)}px`;
}

function getTableHeaderGroups() {
  return [];
}

function getMobileTableColumns(columns) {
  return columns.map((column, index) => {
    if (index === 0) {
      return {
        ...column,
        headerClassName: "py-3 ps-3 text-nowrap",
        cellClassName: "py-2 ps-3 text-nowrap fw-semibold",
      };
    }

    return {
      ...column,
      headerClassName: "py-3 pe-3 text-end text-nowrap",
      cellClassName: "py-2 pe-3 text-end text-nowrap",
    };
  });
}

function getChartSeries(tab) {
  if (tab === "F&O") {
    return [
      { key: "indexNet", label: "Index Net", colorClass: "text-blue-400" },
      { key: "stockNet", label: "Stock Net", colorClass: "text-green-400" },
    ];
  }

  if (tab === "FII Sebi") {
    return [
      { key: "equityNet", label: "Equity Net", colorClass: "text-blue-400" },
      { key: "debtNet", label: "Debt Net", colorClass: "text-green-400" },
    ];
  }

  return [
    { key: "fiiNet", label: "FII Net", colorClass: "text-blue-400" },
    { key: "diiNet", label: "DII Net", colorClass: "text-green-400" },
  ];
}

function toActivityRows(rows, columns) {
  const sourceRows = Array.isArray(rows) ? rows : [];
  const amountColumns = (Array.isArray(columns) ? columns : []).filter(
    (column) => column.key !== "date",
  );

  return sourceRows.map((row) => {
    const currentRow = row || {};
    const amounts = amountColumns.reduce((values, column) => {
      values[column.key] = formatAmount(currentRow[column.key], column.signed);
      return values;
    }, {});

    return {
      id: currentRow.date,
      date:
        currentRow.date === "Month till date"
          ? currentRow.date
          : formatDate(currentRow.date),
      ...amounts,
      summary: currentRow.date === "Month till date",
    };
  });
}

function toChartData(rows, tab) {
  return rows
    .filter((row) => row.date !== "Month till date")
    .slice()
    .reverse()
    .map((row) => {
      if (tab === "F&O") {
        return {
          label: formatShortDate(row.date),
          indexNet:
            Number(row.fiiIndexFutNet || 0) + Number(row.fiiIndexOptNet || 0),
          stockNet:
            Number(row.fiiStockFutNet || 0) + Number(row.fiiStockOptNet || 0),
        };
      }

      if (tab === "FII Sebi") {
        return {
          label: formatShortDate(row.date),
          equityNet: row.equityNet,
          debtNet: row.debtNet,
        };
      }

      return {
        label: formatShortDate(row.date),
        fiiNet: row.fiiNet,
        diiNet: row.diiNet,
      };
    });
}

function formatTick(value, compact = false) {
  const safeValue = Number(value);

  if (!Number.isFinite(safeValue) || safeValue === 0) {
    return compact ? "0" : "Rs 0 Cr";
  }

  if (compact) {
    const absoluteValue = Math.abs(safeValue);
    const compactValue =
      absoluteValue >= 1000
        ? `${Number((absoluteValue / 1000).toFixed(1))}k`
        : String(absoluteValue);

    return `${safeValue < 0 ? "-" : ""}${compactValue} Cr`;
  }

  return `${safeValue < 0 ? "Rs -" : "Rs "}${Math.abs(safeValue)} Cr`;
}

function formatCurrency(value) {
  const safeValue = Number(value);

  if (!Number.isFinite(safeValue)) {
    return "N/A";
  }

  return `${safeValue < 0 ? "Rs -" : "Rs "}${Math.abs(safeValue).toFixed(2)} Cr`;
}

function getSeriesColor(serie) {
  if (serie.color) {
    return serie.color;
  }

  if (serie.colorClass?.includes("green")) {
    return "#22c55e";
  }

  if (serie.colorClass?.includes("red")) {
    return "#ef4444";
  }

  return "#3b82f6";
}

function getTabId(tab) {
  return `activity-${String(tab)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;
}

function formatAmount(value, signed = false) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "N/A";
  }

  const formattedAmount = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));
  const sign = amount < 0 ? "−" : signed && amount > 0 ? "+" : "";
  return `${sign}₹${formattedAmount} Cr`;
}

function getLatestDailyActivityRow(rows) {
  return (
    (Array.isArray(rows) ? rows : [])
      .filter((row) => row?.date && row.date !== "Month till date")
      .slice()
      .sort((left, right) =>
        String(right.date).localeCompare(String(left.date)),
      )[0] ?? null
  );
}

function toFiniteNumber(value) {
  const number = Number(value);
  return value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(number)
    ? null
    : number;
}

function formatSignedSummaryAmount(value) {
  if (value === null || value === undefined) {
    return "—";
  }

  const amount = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}₹${amount} Cr`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00+05:30`));
}

function formatShortDate(value) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(new Date(`${value}T00:00:00+05:30`));
}

function formatLastUpdated(row) {
  const timestamp = row?.updatedAt || row?.createdAt;
  const dateValue =
    row?.date && row.date !== "Month till date" ? row.date : timestamp;
  const apiDate = getApiDateParts(dateValue);
  const apiTime = getApiTimeParts(timestamp);

  if (apiDate) {
    return apiTime
      ? `${formatDateParts(apiDate)}, ${formatTimeParts(apiTime)}`
      : formatDateParts(apiDate);
  }

  return "No live data";
}

function getLatestActivityRow(rows) {
  return (
    rows.find((row) => row?.date && row.date !== "Month till date") ||
    rows.find((row) => row?.date || row?.updatedAt || row?.createdAt) ||
    null
  );
}

function getApiDateParts(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (!match) {
    return null;
  }

  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function getApiTimeParts(value) {
  const match = String(value || "").match(/T(\d{2}):(\d{2})/);

  if (!match) {
    return null;
  }

  return {
    hour: Number(match[1]),
    minute: Number(match[2]),
  };
}

function formatDateParts({ year, month, day }) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function formatTimeParts({ hour, minute }) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  })
    .format(new Date(Date.UTC(1970, 0, 1, hour, minute)))
    .toLowerCase();
}

function normalizeActivityResult(result) {
  if (Array.isArray(result)) {
    return {
      rows: result,
      period: null,
    };
  }

  return {
    rows: Array.isArray(result?.rows) ? result.rows : [],
    period: result?.period ?? null,
  };
}

function normalizeMonth(month) {
  return String(month || defaultMonth).padStart(2, "0");
}

function getDefaultPeriod() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "numeric",
    timeZone: "Asia/Kolkata",
  }).formatToParts(new Date());

  return {
    year: Number(parts.find((part) => part.type === "year")?.value) || 2026,
    month: Number(parts.find((part) => part.type === "month")?.value) || 1,
  };
}
