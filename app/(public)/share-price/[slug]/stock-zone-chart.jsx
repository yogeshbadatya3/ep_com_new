"use client";

import { useEffect, useRef, useState } from "react";

export default function StockZoneChart({ companyName, rows, className = "" }) {
  const candles = normalizeCandles(rows);
  const marketStripRows = normalizeMarketStripRows(rows);
  const analysis = buildAnalysis(companyName, candles);

  if (candles.length < 2 || !analysis) {
    return null;
  }

  return (
    <div className={`row g-3 ${className}`}>
      <div className="col-12">
        <MarketDataStrip rows={marketStripRows} />
      </div>
      <div className="col-12">
        <article className="border rounded-3 bg-body p-3 h-100">
          <h2 className="fs-6 fw-bold mb-1 text-body-emphasis">
            {companyName} Bullish / Bearish Zone
          </h2>
          <p className="small text-secondary mb-2 lh-base">
            {analysis.description}
          </p>
          <ZoneCandlestickChartCanvas candles={candles} analysis={analysis} />
        </article>
      </div>
    </div>
  );
}

function MarketDataStrip({ rows }) {
  return (
    <div className="overflow-auto">
      <div className="d-flex flex-nowrap">
        {rows.map((row) => {
          const isPositive = Number(row.changePercent) >= 0;
          const backgroundColor = getStripBackgroundColor(row.changePercent);

          return (
            <div
              className="flex-fill flex-shrink-0 border-end border-body px-2 py-2 text-center"
              key={`${row.date}-${row.value}`}
              style={{ backgroundColor, minWidth: 74 }}
            >
              <div className="small fw-bold text-body-emphasis text-nowrap">
                {formatStripDate(row.date)}
              </div>
              <div className="small text-body-emphasis text-nowrap">
                {formatDecimal(row.value)}
              </div>
              <div
                className={`small fw-semibold text-nowrap ${
                  isPositive ? "text-success" : "text-danger"
                }`}
              >
                {formatStripPercent(row.changePercent)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getStripBackgroundColor(value) {
  const percent = Math.abs(Number(value));
  const intensity =
    percent >= 2 ? 0.55 : percent >= 1 ? 0.42 : percent >= 0.5 ? 0.3 : 0.18;
  const isPositive = Number(value) >= 0;

  return isPositive
    ? `rgba(25, 135, 84, ${intensity})`
    : `rgba(220, 53, 69, ${intensity})`;
}

function buildAnalysis(companyName, candles) {
  if (candles.length < 2) {
    return null;
  }

  const latest = candles[candles.length - 1];
  const previous = candles[candles.length - 2];
  const reversalLevel = Number.isFinite(latest.reversalPoint)
    ? latest.reversalPoint
    : Math.round(Math.max(latest.high, latest.close));
  const supportLevels = uniqueLevels(
    candles
      .slice(-6)
      .map((item) => item.low)
      .sort((a, b) => b - a),
  ).slice(-3);
  const resistanceLevels = uniqueLevels(
    candles
      .slice(-6)
      .map((item) => item.high)
      .sort((a, b) => a - b),
  ).slice(-3);
  const apiTrend = getApiTrendTone(latest.supTrendType);
  const isBullish = apiTrend
    ? apiTrend === "bullish"
    : latest.close >= previous.close;
  const trendText = isBullish ? "positive" : "negative";
  const holdText = isBullish
    ? `If you are holding long positions then continue to hold with daily closing stoploss of ${formatPlainNumber(supportLevels[0])}.`
    : `If you are holding short positions then continue to hold with daily closing stoploss of ${reversalLevel}.`;
  const freshText = isBullish
    ? `Fresh short position can be initiated if ${companyName} closes below ${formatPlainNumber(supportLevels[0])} levels.`
    : `Fresh long position can be initiated if ${companyName} closes above ${reversalLevel} levels.`;

  return {
    reversalLevel,
    supportLevels,
    resistanceLevels,
    description: `${companyName} is currently in ${trendText} trend. ${holdText} ${freshText} The support for the ${companyName} is ${formatLevelList(supportLevels)} and the resistance to the up move is at ${formatLevelList(resistanceLevels)} levels.`,
  };
}

export function ZoneCandlestickChart({ companyName, rows, className = "" }) {
  const candles = normalizeCandles(rows);
  const analysis = buildAnalysis(companyName, candles);

  if (candles.length < 2 || !analysis) {
    return null;
  }

  return (
    <div className={className}>
      <ZoneCandlestickChartCanvas candles={candles} analysis={analysis} />
    </div>
  );
}

function ZoneCandlestickChartCanvas({ candles, analysis }) {
  const [hoveredCandle, setHoveredCandle] = useState(null);
  const chartWrapRef = useRef(null);
  const safeCandles = Array.isArray(candles) ? candles : [];
  const safeAnalysis = analysis || {};

  const [isMobile, setIsMobile] = useState(false);
  const [containerWidth, setContainerWidth] = useState(1180);

  const width = isMobile
    ? Math.max(300, Math.min(460, safeCandles.length * 14 + 70))
    : Math.max(600, Math.round(containerWidth));

  const height = isMobile ? 300 : 320;

  const padding = isMobile
    ? { top: 18, right: 55, bottom: 18, left: 4 }
    : { top: 22, right: 58, bottom: 22, left: 14 };

  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const prices = safeCandles.reduce((values, item) => {
    values.push(item.high, item.low, item.open, item.close);
    return values;
  }, []);

  const rawMin = Math.min(...prices, safeAnalysis.reversalLevel);
  const rawMax = Math.max(...prices, safeAnalysis.reversalLevel);

  const range = rawMax - rawMin || 1;

  const min = rawMin - range * 0.14;
  const max = rawMax + range * 0.16;

  const candleGap = plotWidth / candles.length;

  const bodyWidth = isMobile
    ? Math.max(2.5, Math.min(12, candleGap * 0.62))
    : Math.max(5, Math.min(20, candleGap * 0.72));

  const yFor = (value) =>
    padding.top + ((max - value) / (max - min)) * plotHeight;

  const xFor = (index) => padding.left + candleGap * index + candleGap / 2;

  const gridValues = Array.from(
    { length: 6 },
    (_, index) => min + ((max - min) / 5) * index,
  );

  const markers = buildZoneMarkers(candles);

  const handlePointerMove = (event) => {
    if (!chartWrapRef.current) return;

    const svg = event.currentTarget;
    const rect = svg.getBoundingClientRect();

    const scaleX = width / rect.width;
    const scaleY = height / rect.height;

    const svgX = (event.clientX - rect.left) * scaleX;
    const svgY = (event.clientY - rect.top) * scaleY;

    if (
      svgX < padding.left ||
      svgX > width - padding.right ||
      svgY < padding.top ||
      svgY > height - padding.bottom
    ) {
      return;
    }

    const rawIndex = (svgX - padding.left) / candleGap - 0.5;

    const index = Math.max(
      0,
      Math.min(candles.length - 1, Math.round(rawIndex)),
    );

    const candle = candles[index];

    if (!candle) return;

    const price = max - ((svgY - padding.top) / plotHeight) * (max - min);

    setHoveredCandle({
      candle,
      index,
      cursorX: svgX,
      cursorY: svgY,
      price,
    });
  };

  const handlePointerLeave = () => {
    setHoveredCandle(null);
  };

  const handlePointerDown = (event) => {
    handlePointerMove(event);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
  };

  const handlePointerUp = (event) => {
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {}
  };

  const crosshair = hoveredCandle
    ? {
        x: hoveredCandle.cursorX,
        y: hoveredCandle.cursorY,
      }
    : null;

  const tooltip = hoveredCandle
    ? buildCrosshairTooltip({
        candle: hoveredCandle.candle,
        width,
        height,
        padding,
        x: hoveredCandle.cursorX,
        y: hoveredCandle.cursorY,
      })
    : null;

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }

    const mediaQuery = window.matchMedia("(max-width: 767.98px)");

    const updateIsMobile = () => {
      setIsMobile(mediaQuery.matches);
    };

    updateIsMobile();

    addMediaListener(mediaQuery, updateIsMobile);

    return () => {
      removeMediaListener(mediaQuery, updateIsMobile);
    };
  }, []);

  useEffect(() => {
    if (!chartWrapRef.current) {
      return undefined;
    }

    const updateWidth = () => {
      setContainerWidth(chartWrapRef.current?.clientWidth || 1180);
    };

    if (typeof ResizeObserver === "undefined") {
      updateWidth();
      window.addEventListener("resize", updateWidth);
      return () => window.removeEventListener("resize", updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);

    updateWidth();
    observer.observe(chartWrapRef.current);

    return () => observer.disconnect();
  }, []);

  return (
    <div className="w-100 overflow-hidden" ref={chartWrapRef}>
      <svg
        aria-label="Bullish and bearish zone candlestick chart"
        className="d-block w-100"
        role="img"
        viewBox={`0 0 ${width} ${height}`}
        style={{
          height,
          cursor: hoveredCandle ? "crosshair" : "default",
        }}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
      >
        {/* Background */}
        <rect width={width} height={height} fill="transparent" />

        {gridValues.map((value) => {
          const y = yFor(value);

          return (
            <g key={value}>
              <line
                x1={padding.left}
                x2={width - padding.right + 24}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.09"
              />

              <text
                x={width - padding.right + 12}
                y={y + 4}
                fill="currentColor"
                opacity="0.48"
                fontSize="10"
              >
                Rs {formatPlainNumber(value)}
              </text>
            </g>
          );
        })}

        {/* Bottom axis */}
        <line
          x1={padding.left}
          x2={width - padding.right}
          y1={height - padding.bottom}
          y2={height - padding.bottom}
          stroke="currentColor"
          strokeOpacity="0.22"
        />

        {/* Right axis */}
        <line
          x1={width - padding.right}
          x2={width - padding.right}
          y1={padding.top}
          y2={height - padding.bottom}
          stroke="currentColor"
          strokeOpacity="0.12"
        />

        <line
          x1={padding.left + 16}
          x2={width - padding.right - 10}
          y1={yFor(safeAnalysis.reversalLevel)}
          y2={yFor(safeAnalysis.reversalLevel)}
          stroke="#f0b400"
          strokeDasharray="4 5"
          strokeWidth="1.2"
        />

        {candles.map((candle, index) => {
          const x = xFor(index);

          const openY = yFor(candle.open);
          const closeY = yFor(candle.close);
          const highY = yFor(candle.high);
          const lowY = yFor(candle.low);

          const isUp = candle.close >= candle.open;

          const color = isUp ? "#00b98e" : "#f25534";

          return (
            <g
              key={`${candle.date}-${index}`}
              opacity={hoveredCandle && hoveredCandle.index !== index ? 0.9 : 1}
            >
              {/* Wick */}
              <line
                x1={x}
                x2={x}
                y1={highY}
                y2={lowY}
                stroke={color}
                strokeWidth="1"
              />

              {/* Body */}
              <rect
                x={x - bodyWidth / 2}
                y={Math.min(openY, closeY)}
                width={bodyWidth}
                height={Math.max(2, Math.abs(closeY - openY))}
                fill={color}
                rx="1.5"
              />
            </g>
          );
        })}
        <ChartBadge
          x={padding.left + 10}
          y={Math.max(padding.top + 2, yFor(safeAnalysis.reversalLevel) - 22)}
          label={`Reversal Level ${formatPlainNumber(safeAnalysis.reversalLevel)}`}
          tone="warning"
        />

        {markers.map((marker) => (
          <g key={`${marker.label}-${marker.index}`}>
            <circle
              cx={xFor(marker.index)}
              cy={yFor(marker.value)}
              fill={marker.tone === "bullish" ? "#087d28" : "#c00000"}
              r="3.5"
            />

            <ChartBadge
              x={xFor(marker.index) - 22}
              y={yFor(marker.value) + marker.offset}
              label={marker.label}
              tone={marker.tone}
            />
          </g>
        ))}

        {crosshair ? (
          <g pointerEvents="none">
            {/* Vertical dotted line */}
            <line
              x1={crosshair.x}
              x2={crosshair.x}
              y1={padding.top}
              y2={height - padding.bottom}
              stroke="currentColor"
              strokeOpacity="0.35"
              strokeDasharray="3 4"
              strokeWidth="1"
            />

            {/* Horizontal dotted line */}
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={crosshair.y}
              y2={crosshair.y}
              stroke="currentColor"
              strokeOpacity="0.35"
              strokeDasharray="3 4"
              strokeWidth="1"
            />

            {/* Crosshair point */}
            <circle
              cx={crosshair.x}
              cy={crosshair.y}
              r="3"
              fill="currentColor"
            />

            {/* Price label */}
            {/* <g
              transform={`translate(${
                width - padding.right + 2
              } ${crosshair.y - 9})`}
            >
              <rect width="58" height="18" rx="3" fill="currentColor" />

              <text
                x="29"
                y="12"
                textAnchor="middle"
                fill="var(--bs-body-bg)"
                fontSize="9"
                fontWeight="700"
              >
                {formatPlainNumber(hoveredCandle.price)}
              </text>
            </g> */}

            {/* OHLC tooltip */}
            {tooltip ? <ChartCrosshairTooltip tooltip={tooltip} /> : null}
          </g>
        ) : null}
      </svg>
    </div>
  );
}

function addMediaListener(mediaQuery, handler) {
  if (typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", handler);
    return;
  }

  mediaQuery.addListener?.(handler);
}

function removeMediaListener(mediaQuery, handler) {
  if (typeof mediaQuery.removeEventListener === "function") {
    mediaQuery.removeEventListener("change", handler);
    return;
  }

  mediaQuery.removeListener?.(handler);
}

function ChartCrosshairTooltip({ tooltip }) {
  return (
    <g transform={`translate(${tooltip.x} ${tooltip.y})`}>
      <rect
        width={tooltip.width}
        height={tooltip.height}
        rx="6"
        fill="var(--bs-body-bg)"
        stroke="currentColor"
        strokeOpacity="0.18"
      />

      <text x="10" y="18" fill="currentColor" fontSize="11" fontWeight="700">
        {tooltip.title}
      </text>

      {tooltip.rows.map((row, index) => (
        <text
          key={row.label}
          x="10"
          y={36 + index * 13}
          fill="currentColor"
          fontSize="10"
        >
          {row.label}: {row.value}
        </text>
      ))}
    </g>
  );
}

function buildCrosshairTooltip({ candle, width, height, padding, x, y }) {
  const tooltipWidth = 112;
  const tooltipHeight = 92;

  let tooltipX = x + 12;

  if (tooltipX + tooltipWidth > width - padding.right) {
    tooltipX = x - tooltipWidth - 12;
  }

  let tooltipY = y - tooltipHeight / 2;

  tooltipY = Math.max(
    padding.top + 4,
    Math.min(height - padding.bottom - tooltipHeight - 4, tooltipY),
  );

  return {
    x: tooltipX,
    y: tooltipY,
    width: tooltipWidth,
    height: tooltipHeight,

    title: formatTooltipDate(candle.date),

    rows: [
      {
        label: "Open",
        value: formatPlainNumber(candle.open),
      },
      {
        label: "High",
        value: formatPlainNumber(candle.high),
      },
      {
        label: "Low",
        value: formatPlainNumber(candle.low),
      },
      {
        label: "Close",
        value: formatPlainNumber(candle.close),
      },
      {
        label: "Change",
        value: formatSignedPercent(candle.changePercent),
      },
    ],
  };
}

function ChartBadge({ x, y, label, tone }) {
  const width = Math.max(56, label.length * 5.8 + 14);
  const fill =
    tone === "warning" ? "#ffc107" : tone === "bullish" ? "#087d28" : "#c00000";
  const textFill = tone === "warning" ? "#000000" : "#ffffff";

  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={width} height="18" rx="4" fill={fill} />
      <text
        x={width / 2}
        y="12.5"
        fill={textFill}
        fontSize="9"
        fontWeight="700"
        textAnchor="middle"
      >
        {label}
      </text>
    </g>
  );
}

function buildZoneMarkers(candles) {
  const apiMarkers = candles
    .map((candle, index) => {
      const tone = getApiTrendTone(candle.supTrendType);

      if (!tone || !String(candle.supTrendType).startsWith("entered_in_")) {
        return null;
      }

      return {
        index,
        value: tone === "bullish" ? candle.low : candle.high,
        label: tone === "bullish" ? "Bullish" : "Bearish",
        tone,
        offset: tone === "bullish" ? 14 : -30,
      };
    })
    .filter(Boolean);

  if (apiMarkers.length) {
    return apiMarkers;
  }

  const markerIndexes =
    candles.length < 28
      ? [
          Math.max(1, Math.floor(candles.length * 0.3)),
          Math.max(2, Math.floor(candles.length * 0.72)),
        ]
      : [
          Math.max(1, Math.floor(candles.length * 0.24)),
          Math.max(2, Math.floor(candles.length * 0.36)),
          Math.max(3, Math.floor(candles.length * 0.64)),
          Math.max(4, Math.floor(candles.length * 0.8)),
        ];

  return markerIndexes
    .map((index, markerIndex) => {
      const candle = candles[index];

      if (!candle) {
        return null;
      }

      const isBullish =
        markerIndexes.length === 2 ? markerIndex === 0 : markerIndex % 2 === 0;

      return {
        index,
        value: isBullish ? candle.low : candle.high,
        label: isBullish ? "Bullish" : "Bearish",
        tone: isBullish ? "bullish" : "bearish",
        offset: isBullish ? 14 : -30,
      };
    })
    .filter(Boolean);
}

function getApiTrendTone(value) {
  const trend = String(value || "").toLowerCase();

  if (trend.includes("bullish")) return "bullish";
  if (trend.includes("bearish")) return "bearish";

  return null;
}

function normalizeMarketStripRows(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const value = getFiniteNumber(row.price ?? row.close ?? row.Close);
      const changePercent = getFiniteNumber(
        row.changePercent ??
          row.change ??
          row.Change ??
          row.perChange ??
          row.PerChange,
      );

      return row.date || row.dateValue
        ? {
            date: row.dateValue || row.date,
            value,
            changePercent,
          }
        : null;
    })
    .filter(
      (row) =>
        row && Number.isFinite(row.value) && Number.isFinite(row.changePercent),
    )
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

function normalizeCandles(rows) {
  const sortedRows = (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const close = Number(row.price);
      const open = Number(row.open ?? close);
      const high = Number(row.high ?? Math.max(open, close));
      const low = Number(row.low ?? Math.min(open, close));

      return {
        date: row.dateValue || row.date,
        open: Number.isFinite(open) ? open : close,
        high: Number.isFinite(high) ? high : Math.max(open, close),
        low: Number.isFinite(low) ? low : Math.min(open, close),
        close,
        changePercent: Number(row.changePercent),
        reversalPoint: getFiniteNumber(row.reversalPoint),
        supTrendType: row.supTrendType,
      };
    })
    .filter(
      (row) =>
        row.date &&
        Number.isFinite(row.open) &&
        Number.isFinite(row.high) &&
        Number.isFinite(row.low) &&
        Number.isFinite(row.close),
    )
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const candlesWithChange = sortedRows.map((row, index) => {
    const previous = sortedRows[index - 1];
    const changePercent =
      Number.isFinite(row.changePercent) || !previous?.close
        ? row.changePercent
        : ((row.close - previous.close) / previous.close) * 100;

    return {
      ...row,
      changePercent,
    };
  });

  return candlesWithChange;
}

function uniqueLevels(values) {
  return [...new Set(values.map((value) => Math.round(value)))];
}

function formatLevelList(values) {
  return values.map(formatPlainNumber).join(" - ");
}

function formatPlainNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return Math.round(number).toLocaleString("en-IN");
}

function formatSignedPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return `${number >= 0 ? "+" : ""}${number.toFixed(2)}%`;
}

function formatStripPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return `(${number.toFixed(2)}%)`;
}

function formatTooltipDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value || "--");
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatStripDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value || "--");
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

function formatDecimal(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return number.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
}

function getFiniteNumber(value) {
  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}
