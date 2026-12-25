"use client";

import { useEffect, useRef, useState } from "react";

const PERIODS = [
  { label: "1D", unit: "D", value: "1" },
  { label: "1M", unit: "M", value: "1" },
  { label: "3M", unit: "M", value: "3" },
  { label: "6M", unit: "M", value: "6" },
  { label: "1Yr", unit: "Y", value: "1" },
  { label: "3Yrs", unit: "Y", value: "3" },
  { label: "5Yrs", unit: "Y", value: "5" },
];

const COLORS = {
  positive: "#198754",
  negative: "#dc3545",

  positiveFill: "rgba(25, 135, 84, 0.10)",
  negativeFill: "rgba(220, 53, 69, 0.10)",

  volume: "rgba(108, 117, 125, 0.25)",

  candleUp: "#198754",
  candleDown: "#dc3545",
  candleUnchanged: "#6c757d",
};

const candlestickPlugin = {
  id: "candlestickPlugin",

  afterDatasetsDraw(chart) {
    const pluginOptions = chart.options.plugins?.candlestickPlugin;
    const candleData = pluginOptions?.data;

    if (!Array.isArray(candleData) || candleData.length === 0) {
      return;
    }

    const xScale = chart.scales.x;
    const priceScale = chart.scales.price;

    if (!xScale || !priceScale) {
      return;
    }

    const chartArea = chart.chartArea;

    if (!chartArea) {
      return;
    }

    const ctx = chart.ctx;

    let minimumDistance = Infinity;

    for (let i = 1; i < candleData.length; i++) {
      const previousX = xScale.getPixelForValue(candleData[i - 1].index);
      const currentX = xScale.getPixelForValue(candleData[i].index);
      const distance = Math.abs(currentX - previousX);

      if (Number.isFinite(distance) && distance > 0) {
        minimumDistance = Math.min(minimumDistance, distance);
      }
    }

    if (!Number.isFinite(minimumDistance)) {
      minimumDistance = 12;
    }

    const is1D = pluginOptions?.is1D === true;

    let candleWidth;

    if (is1D) {
      candleWidth = minimumDistance * 0.55;

      candleWidth = Math.max(3, Math.min(candleWidth, 9));
    } else {
      candleWidth = minimumDistance * 0.7;

      candleWidth = Math.max(3, Math.min(candleWidth, 14));
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(
      chartArea.left,
      chartArea.top,
      chartArea.right - chartArea.left,
      chartArea.bottom - chartArea.top,
    );
    ctx.clip();
    candleData.forEach((item) => {
      const x = xScale.getPixelForValue(item.index);
      const openY = priceScale.getPixelForValue(item.open);
      const highY = priceScale.getPixelForValue(item.high);
      const lowY = priceScale.getPixelForValue(item.low);
      const closeY = priceScale.getPixelForValue(item.close);

      if (
        !Number.isFinite(x) ||
        !Number.isFinite(openY) ||
        !Number.isFinite(highY) ||
        !Number.isFinite(lowY) ||
        !Number.isFinite(closeY)
      ) {
        return;
      }
      if (
        x < chartArea.left - candleWidth ||
        x > chartArea.right + candleWidth
      ) {
        return;
      }

      let candleColor = COLORS.candleUnchanged;
      if (item.close > item.open) {
        candleColor = COLORS.candleUp;
      } else if (item.close < item.open) {
        candleColor = COLORS.candleDown;
      }

      const wickX = Math.round(x) + 0.5;
      ctx.beginPath();
      ctx.strokeStyle = candleColor;
      ctx.lineWidth = 1;
      ctx.moveTo(wickX, highY);
      ctx.lineTo(wickX, lowY);
      ctx.stroke();

      const bodyTop = Math.min(openY, closeY);
      const bodyBottom = Math.max(openY, closeY);
      let bodyHeight = bodyBottom - bodyTop;

      if (bodyHeight < 2) {
        bodyHeight = 2;
      }

      let bodyLeft = x - candleWidth / 2;
      let bodyRight = x + candleWidth / 2;
      bodyLeft = Math.max(bodyLeft, chartArea.left);
      bodyRight = Math.min(bodyRight, chartArea.right);
      const actualBodyWidth = bodyRight - bodyLeft;

      if (actualBodyWidth <= 0) {
        return;
      }
      ctx.fillStyle = candleColor;
      ctx.fillRect(bodyLeft, bodyTop, actualBodyWidth, bodyHeight);
      ctx.strokeStyle = candleColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(bodyLeft, bodyTop, actualBodyWidth, bodyHeight);
    });
    ctx.restore();
  },
};

// chart.js is loaded lazily so it stays out of the initial page bundle; it
// downloads while the chart data request is in flight.
let chartLibPromise = null;

function loadChartLib() {
  if (!chartLibPromise) {
    chartLibPromise = import("chart.js/auto").then(({ default: Chart }) => {
      Chart.register(candlestickPlugin);
      return Chart;
    });
  }

  return chartLibPromise;
}

export default function StockPerformanceChart({
  coCode,
  exchange = "nse",
  companySymbol = "—",
  defaultPeriod = "3M",
  quoteData,
  refreshKey,
  chartHeight = 250,
}) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const themeVersion = useChartThemeVersion();

  const [chartData, setChartData] = useState([]);

  const [oneDayReturn, setOneDayReturn] = useState(null);

  const [selectedPeriod, setSelectedPeriod] = useState(
    PERIODS.some((period) => period.label === defaultPeriod)
      ? defaultPeriod
      : "3M",
  );

  const [chartType, setChartType] = useState("line");

  const [loading, setLoading] = useState(true);
  const [Chart, setChart] = useState(null);
  const usesExternalQuote = quoteData !== undefined;

  useEffect(() => {
    let active = true;

    loadChartLib()
      .then((ChartLib) => {
        if (active) {
          setChart(() => ChartLib);
        }
      })
      .catch((error) => {
        chartLibPromise = null;
        console.error("Chart library load error:", error);
      });

    return () => {
      active = false;
    };
  }, []);

function getChartApiUrl(period) {
  const mode = period.label === "1D" ? "i" : "h";

  return `/api/stocks/stock-chart?coCode=${encodeURIComponent(
    coCode,
  )}&exchange=${encodeURIComponent(exchange)}&mode=${encodeURIComponent(
    mode,
  )}&unit=${encodeURIComponent(period.unit)}&value=${encodeURIComponent(
    period.value,
  )}`;
}

  useEffect(() => {
    if (!coCode) {
      setChartData([]);
      setOneDayReturn(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    async function fetchChartData() {
      try {
        setLoading(true);
        setOneDayReturn(null);

        const period =
          PERIODS.find((item) => item.label === selectedPeriod) ||
          PERIODS.find((item) => item.label === defaultPeriod) ||
          PERIODS.find((item) => item.label === "3M");

        const url = getChartApiUrl(period);
        const requestOptions = {
          cache: "no-store",
          signal: controller.signal,
        };

        const [response, quoteResponse] = await Promise.all([
          fetch(url, requestOptions),
          !usesExternalQuote && selectedPeriod === "1D"
            ? fetch(
                `/api/stocks/details?coCode=${encodeURIComponent(
                  coCode,
                )}&exchange=${encodeURIComponent(exchange)}`,
                requestOptions,
              )
            : Promise.resolve(null),
        ]);

        if (!response.ok) {
          throw new Error(
            `API Error ${response.status}: ${response.statusText}`,
          );
        }

        const result = await response.json();

        const quoteResult = quoteResponse?.ok
          ? await quoteResponse.json()
          : null;

        if (cancelled) {
          return;
        }

        if (!usesExternalQuote) {
          const quoteChange = Number(quoteResult?.data?.change);
          setOneDayReturn(
            selectedPeriod === "1D" && Number.isFinite(quoteChange)
              ? quoteChange
              : null,
          );
        }

        const rawData = Array.isArray(result?.data) ? result.data : [];

        const formattedData = rawData
          .map((item) => {
            const date =
              item?.upd_Date ??
              item?.Upd_Date ??
              item?.UPD_DATE ??
              item?.date ??
              item?.Date ??
              item?.datetime ??
              item?.Datetime ??
              item?.timestamp ??
              item?.Timestamp;

            const rawPrice =
              item?.price ??
              item?.Price ??
              item?.PRICE ??
              item?.close ??
              item?.Close ??
              item?.CLOSE ??
              item?.Close_Price ??
              item?.closePrice ??
              item?.closingPrice ??
              item?.ClosePrice;

            const price = Number(rawPrice);

            const rawOpen =
              item?.open ??
              item?.Open ??
              item?.OPEN ??
              item?.Open_Price ??
              item?.openPrice ??
              item?.OpeningPrice;

            const rawHigh =
              item?.high ??
              item?.High ??
              item?.HIGH ??
              item?.High_Price ??
              item?.highPrice ??
              item?.HighestPrice;

            const rawLow =
              item?.low ??
              item?.Low ??
              item?.LOW ??
              item?.Low_Price ??
              item?.lowPrice ??
              item?.LowestPrice;

            const rawClose =
              item?.close ??
              item?.Close ??
              item?.CLOSE ??
              item?.Close_Price ??
              item?.closePrice ??
              item?.closingPrice ??
              item?.ClosePrice;

            const open = Number(rawOpen);
            const high = Number(rawHigh);
            const low = Number(rawLow);
            const close = Number(rawClose);

            const rawVolume =
              item?.Volume ??
              item?.volume ??
              item?.VOL ??
              item?.Vol ??
              item?.VOLUME ??
              item?.volume_traded ??
              item?.Volume_Traded ??
              0;

            const volume = Number(rawVolume);

            return {
              date,
              price,
              rawOpen: Number.isFinite(open) ? open : null,
              rawHigh: Number.isFinite(high) ? high : null,
              rawLow: Number.isFinite(low) ? low : null,
              rawClose: Number.isFinite(close) ? close : null,
              volume: Number.isFinite(volume) ? volume : 0,
            };
          })
          .filter((item) => {
            if (!item.date) {
              return false;
            }

            if (!Number.isFinite(item.price) || item.price <= 0) {
              return false;
            }

            return Number.isFinite(parseApiDate(item.date));
          });

        formattedData.sort(
          (a, b) => parseApiDate(a.date) - parseApiDate(b.date),
        );

        const uniqueData = [];

        const seen = new Set();

        formattedData.forEach((item) => {
          const timestamp = parseApiDate(item.date);

          if (!seen.has(timestamp)) {
            seen.add(timestamp);
            uniqueData.push(item);
          }
        });

        const finalData = uniqueData.map((item, index) => {
          const currentPrice = Number(item.price);

          const previousItem = uniqueData[index - 1];

          const previousPrice = previousItem
            ? Number(previousItem.price)
            : currentPrice;

          if (selectedPeriod === "1D") {
            const open = index === 0 ? currentPrice : previousPrice;
            const close = currentPrice;
            const high = Math.max(open, close);
            const low = Math.min(open, close);

            return {
              date: item.date,
              price: currentPrice,
              open,
              high,
              low,
              close,
              volume: item.volume,
            };
          }

          let open = item.rawOpen;

          if (!Number.isFinite(open)) {
            open = index === 0 ? currentPrice : previousPrice;
          }

          let close = item.rawClose;

          if (!Number.isFinite(close)) {
            close = currentPrice;
          }

          let high = item.rawHigh;

          if (!Number.isFinite(high)) {
            high = Math.max(open, close);
          }

          let low = item.rawLow;

          if (!Number.isFinite(low)) {
            low = Math.min(open, close);
          }

          high = Math.max(high, open, close);

          low = Math.min(low, open, close);

          return {
            date: item.date,
            price: currentPrice,
            open,
            high,
            low,
            close,
            volume: item.volume,
          };
        });

        const marketData =
          selectedPeriod === "1D"
            ? finalData.filter((item) => isWithinIndianMarketHours(item.date))
            : finalData;

        setChartData(marketData);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Chart API error:", error);
        }

        if (!cancelled) {
          setChartData([]);
          setOneDayReturn(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchChartData();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [coCode, exchange, selectedPeriod, usesExternalQuote, refreshKey]);

  useEffect(() => {
    if (!usesExternalQuote) {
      return;
    }

    if (selectedPeriod !== "1D") {
      setOneDayReturn(null);
      return;
    }

    const quoteChange = Number(quoteData?.change);
    setOneDayReturn(Number.isFinite(quoteChange) ? quoteChange : null);
  }, [quoteData, selectedPeriod, usesExternalQuote]);

  let returnPercentage = oneDayReturn;

  if (returnPercentage === null && chartData.length >= 1) {
    const firstPrice =
      selectedPeriod === "1D"
        ? Number(chartData[0].open)
        : Number(chartData[0].price);

    const lastPrice = Number(
      chartData[chartData.length - 1].close ??
        chartData[chartData.length - 1].price,
    );

    if (
      Number.isFinite(firstPrice) &&
      Number.isFinite(lastPrice) &&
      firstPrice > 0
    ) {
      returnPercentage = ((lastPrice - firstPrice) / firstPrice) * 100;
    }
  }

  const hasReturnPercentage = Number.isFinite(returnPercentage);
  const isPositive = returnPercentage >= 0;
  const lineColor = isPositive ? COLORS.positive : COLORS.negative;
  const fillColor = isPositive ? COLORS.positiveFill : COLORS.negativeFill;

  useEffect(() => {
    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    if (!Chart || !canvasRef.current || chartData.length === 0) {
      return;
    }

    const theme = getChartThemeColors();

    if (chartType === "line") {
      const labels = chartData.map((item) =>
        formatChartDate(item.date, selectedPeriod),
      );

      const prices = chartData.map((item) => item.price);

      const volumes = chartData.map((item) => item.volume);

      const datasets = [
        ...(selectedPeriod !== "1D"
          ? [
              {
                type: "bar",
                label: "Volume",
                data: volumes,
                yAxisID: "volume",
                backgroundColor: COLORS.volume,
                borderWidth: 0,
                barPercentage: 0.9,
                categoryPercentage: 1,
                order: 2,
              },
            ]
          : []),

        {
          type: "line",
          label: "Price",
          data: prices,
          yAxisID: "price",
          borderColor: lineColor,
          backgroundColor: fillColor,
          borderWidth: 1,
          fill: true,
          tension: selectedPeriod === "1D" ? 0.15 : 0.25,
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: lineColor,
          pointHoverBorderColor: "#ffffff",
          pointHoverBorderWidth: 2,
          order: 1,
        },
      ];

      chartRef.current = new Chart(canvasRef.current, {
        type: "bar",
        data: {
          labels,
          datasets,
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          interaction: {
            mode: "index",
            intersect: false,
          },

          plugins: {
            legend: {
              display: false,
            },
            tooltip: {
              backgroundColor: theme.tooltipBg,
              titleColor: theme.bodyText,
              bodyColor: theme.bodyText,
              borderColor: theme.border,
              borderWidth: 1,
              padding: 10,
              displayColors: false,
              callbacks: {
                title: (tooltipItems) => {
                  const index = tooltipItems[0]?.dataIndex;

                  const item = chartData[index];

                  if (!item?.date) {
                    return "";
                  }

                  return formatTooltipDate(item.date, selectedPeriod);
                },

                label: (context) => {
                  if (context.dataset.label === "Price") {
                    return `Price: ₹${Number(context.raw).toLocaleString(
                      "en-IN",
                      {
                        minimumFractionDigits: 2,

                        maximumFractionDigits: 2,
                      },
                    )}`;
                  }

                  return `Volume: ${Number(context.raw).toLocaleString(
                    "en-IN",
                  )}`;
                },
              },
            },
          },

          scales: {
            x: {
              grid: {
                display: false,
              },

              border: {
                display: true,
              },

              ticks: {
                color: theme.text,

                font: {
                  size: 11,
                },

                maxTicksLimit: 8,
                autoSkip: true,
                maxRotation: 0,
                minRotation: 0,
              },
            },

            volume: {
              type: "linear",
              position: "left",
              beginAtZero: true,
              display: true,
              grid: {
                display: false,
              },

              border: {
                display: true,
              },

              ticks: {
                display: true,
                color: theme.text,
                font: {
                  size: 11,
                },

                maxTicksLimit: 7,
                padding: 4,
                callback: (value) => formatVolumeAxis(value),
              },
            },

            price: {
              type: "linear",
              position: "right",
              beginAtZero: false,
              grid: {
                display: false,
              },

              border: {
                display: true,
              },

              ticks: {
                color: theme.text,

                font: {
                  size: 11,
                },

                maxTicksLimit: 9,

                callback: (value) =>
                  `₹${Number(value).toLocaleString("en-IN", {
                    maximumFractionDigits: 0,
                  })}`,
              },
            },
          },
        },
      });
    } else {
      const candleData = chartData.map((item, index) => ({
        index,
        timestamp: parseApiDate(item.date),
        open: Number(item.open),
        high: Number(item.high),
        low: Number(item.low),
        close: Number(item.close),
      }));

      const volumes = chartData.map((item, index) => ({
        x: index,
        y: Number(item.volume),
      }));

      const anchorData = chartData.map((item, index) => ({
        x: index,
        y: Number(item.close),
      }));

      const firstTimestamp = candleData[0]?.timestamp;

      const lastTimestamp = candleData[candleData.length - 1]?.timestamp;

      const datasets = [
        ...(selectedPeriod !== "1D"
          ? [
              {
                type: "bar",
                label: "Volume",
                data: volumes,
                yAxisID: "volume",
                backgroundColor: COLORS.volume,
                borderWidth: 0,
                barPercentage: 0.85,
                categoryPercentage: 1,
                order: 2,
              },
            ]
          : []),

        {
          type: "line",
          label: "Price",
          data: anchorData,
          yAxisID: "price",
          borderWidth: 0,
          borderColor: "transparent",
          backgroundColor: "transparent",
          pointRadius: 0,
          pointHoverRadius: selectedPeriod === "1D" ? 6 : 7,
          pointHitRadius: selectedPeriod === "1D" ? 12 : 15,
          showLine: false,
          order: 1,
        },
      ];

      const priceDatasetIndex = datasets.findIndex(
        (dataset) => dataset.label === "Price",
      );

      chartRef.current = new Chart(canvasRef.current, {
        type: "line",

        data: {
          datasets,
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          interaction: {
            mode: "nearest",
            intersect: false,
          },

          plugins: {
            candlestickPlugin: {
              data: candleData,
              is1D: selectedPeriod === "1D",
            },

            legend: {
              display: false,
            },

            tooltip: {
              backgroundColor: theme.tooltipBg,
              titleColor: theme.bodyText,
              bodyColor: theme.bodyText,
              borderColor: theme.border,
              borderWidth: 1,
              padding: 10,
              displayColors: false,
              filter: (context) => context.datasetIndex === priceDatasetIndex,

              callbacks: {
                title: (tooltipItems) => {
                  if (!tooltipItems.length) {
                    return "";
                  }

                  const index = tooltipItems[0].dataIndex;
                  const item = chartData[index];

                  if (!item?.date) {
                    return "";
                  }

                  return formatTooltipDate(item.date, selectedPeriod);
                },

                label: (context) => {
                  const index = context.dataIndex;
                  const item = chartData[index];

                  if (!item) {
                    return "";
                  }

                  return [
                    `Open: ₹${formatPrice(item.open)}`,
                    `High: ₹${formatPrice(item.high)}`,
                    `Low: ₹${formatPrice(item.low)}`,
                    `Close: ₹${formatPrice(item.close)}`,
                    `Volume: ${Number(item.volume).toLocaleString("en-IN")}`,
                  ];
                },
              },
            },
          },

          scales: {
            x: {
              type: "linear",
              min: 0,
              max: Math.max(0, chartData.length - 1),
              bounds: "data",
              offset: false,
              grace: 0,
              grid: {
                display: false,
              },

              border: {
                display: true,
              },

              ticks: {
                color: theme.text,

                font: {
                  size: 11,
                },

                maxTicksLimit: selectedPeriod === "1D" ? 7 : 8,
                autoSkip: true,
                maxRotation: 0,
                minRotation: 0,
                padding: 4,

                callback: (value) => {
                  const index = Math.round(Number(value));

                  const item = chartData[index];

                  if (!item?.date) {
                    return "";
                  }

                  return formatChartDate(item.date, selectedPeriod);
                },
              },
            },

            volume: {
              type: "linear",
              position: "left",
              beginAtZero: true,
              display: true,

              grid: {
                display: false,
              },

              border: {
                display: true,
              },

              ticks: {
                display: true,
                color: theme.text,

                font: {
                  size: 11,
                },

                maxTicksLimit: 7,
                padding: 4,

                callback: (value) => formatVolumeAxis(value),
              },
            },

            price: {
              type: "linear",
              position: "right",
              beginAtZero: false,

              grid: {
                display: false,
              },

              border: {
                display: true,
              },

              ticks: {
                color: theme.text,

                font: {
                  size: 11,
                },

                maxTicksLimit: 9,
                padding: 4,

                callback: (value) =>
                  `₹${Number(value).toLocaleString("en-IN", {
                    maximumFractionDigits: 0,
                  })}`,
              },
            },
          },
        },
      });
    }

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [
    Chart,
    chartData,
    selectedPeriod,
    chartType,
    isPositive,
    lineColor,
    fillColor,
    themeVersion,
  ]);

  return (
    <div>
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 mb-2">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span className="fw-medium">{companySymbol || "—"}</span>

          <span className="text-muted">{selectedPeriod} Returns</span>

          {!loading && hasReturnPercentage && (
            <span
              className={
                isPositive
                  ? "text-success fw-semibold"
                  : "text-danger fw-semibold"
              }
            >
              {isPositive ? "+" : ""}
              {returnPercentage.toFixed(2)}%
            </span>
          )}
        </div>

        <div className="d-flex align-items-center gap-0 flex-nowrap">
          {PERIODS.map((period) => (
            <button
              key={period.label}
              type="button"
              className={`btn btn-sm px-1 ${
                selectedPeriod === period.label
                  ? "btn-primary"
                  : "btn-link text-body-emphasis text-decoration-none"
              }`}
              onClick={() => setSelectedPeriod(period.label)}
            >
              {period.label}
            </button>
          ))}

          <button
            type="button"
            className="btn btn-sm btn-link text-body-emphasis text-decoration-none"
            onClick={() =>
              setChartType((current) =>
                current === "line" ? "candlestick" : "line",
              )
            }
            title={
              chartType === "line"
                ? "Show candlestick chart"
                : "Show line chart"
            }
            aria-label={
              chartType === "line"
                ? "Show candlestick chart"
                : "Show line chart"
            }
          >
            {chartType === "line" ? (
              <i className="fa-solid fa-chart-column fs-6 text-body-emphasis" />
            ) : (
              <i className="fa-solid fa-chart-line fs-6 text-body-emphasis" />
            )}
          </button>
        </div>
      </div>

      <div
        className="w-100 position-relative"
        style={{
          height: `${chartHeight}px`,
        }}
      >
        <canvas
          ref={canvasRef}
          className="d-block w-100 h-100"
          style={{
            height: "100%",
            visibility:
              loading || chartData.length === 0 ? "hidden" : "visible",
            width: "100%",
          }}
        />

        {loading && (
          <div
            className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center text-muted"
            style={{
              background: "#fff",
            }}
          >
            Loading chart...
          </div>
        )}

        {!loading && chartData.length === 0 && (
          <div
            className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center text-muted"
            style={{
              background: "#fff",
            }}
          >
            No chart data available
          </div>
        )}
      </div>
    </div>
  );
}

function parseApiDate(value) {
  if (!value) {
    return NaN;
  }

  if (value instanceof Date) {
    return value.getTime();
  }

  if (typeof value === "number") {
    if (value < 10000000000) {
      return value * 1000;
    }

    return value;
  }

  let timestamp = new Date(value).getTime();

  if (Number.isFinite(timestamp)) {
    return timestamp;
  }

  if (typeof value === "string") {
    timestamp = new Date(value.replace(" ", "T")).getTime();

    if (Number.isFinite(timestamp)) {
      return timestamp;
    }
  }

  return NaN;
}

function isWithinIndianMarketHours(value) {
  const timestamp = parseApiDate(value);

  if (!Number.isFinite(timestamp)) {
    return false;
  }

  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",

    hour: "2-digit",

    minute: "2-digit",

    hour12: false,
  }).formatToParts(new Date(timestamp));

  const hour = Number(parts.find((part) => part.type === "hour")?.value);

  const minute = Number(parts.find((part) => part.type === "minute")?.value);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return false;
  }

  const totalMinutes = hour * 60 + minute;
  // const marketOpen = 9 * 60 + 15;
  const marketOpen = 9 * 60 + 9;
  const marketClose = 15 * 60 + 30;
  return totalMinutes >= marketOpen && totalMinutes <= marketClose;
}

function formatPrice(value) {
  return Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatChartDate(value, period) {
  const timestamp = parseApiDate(value);

  if (!Number.isFinite(timestamp)) {
    return String(value || "");
  }

  const date = new Date(timestamp);

  if (period === "1D") {
    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  return date.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });
}

function formatTooltipDate(value, period) {
  const timestamp = parseApiDate(value);

  if (!Number.isFinite(timestamp)) {
    return String(value || "");
  }

  const date = new Date(timestamp);

  if (period === "1D") {
    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatVolumeAxis(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "";
  }

  if (number >= 1000000) {
    return `${(number / 1000000).toFixed(number % 1000000 === 0 ? 0 : 1)}M`;
  }

  if (number >= 1000) {
    return `${(number / 1000).toFixed(number % 1000 === 0 ? 0 : 1)}K`;
  }

  return number.toLocaleString("en-IN");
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
      bodyText: "#212529",
      border: "#dee2e6",
      text: "#6c757d",
      tooltipBg: "#ffffff",
    };
  }

  const styles = window.getComputedStyle(document.documentElement);
  const isDark =
    document.documentElement.dataset.theme === "dark" ||
    document.documentElement.dataset.bsTheme === "dark";
  const pageText = styles.getPropertyValue("--foreground").trim();
  const pageMuted = styles.getPropertyValue("--muted").trim();
  const pagePanel = styles.getPropertyValue("--panel").trim();
  const pageLine = styles.getPropertyValue("--line").trim();

  return {
    bodyText:
      (isDark && pageText) ||
      styles.getPropertyValue("--bs-body-color").trim() ||
      "#212529",
    border:
      (isDark && pageLine) ||
      styles.getPropertyValue("--bs-border-color").trim() ||
      "#dee2e6",
    text:
      (isDark && pageMuted) ||
      styles.getPropertyValue("--bs-secondary-color").trim() ||
      "#6c757d",
    tooltipBg:
      (isDark && pagePanel) ||
      styles.getPropertyValue("--bs-body-bg").trim() ||
      "#ffffff",
  };
}
