"use client";

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ChartCandlestick, ChevronDown, Expand, RotateCcw, Shrink } from "lucide-react";
import styles from "./technical-chart.module.css";

function LoadingChart() {
  return <div role="status" className={styles.message}>Loading chart…</div>;
}

const ranges = { "1M": 1, "3M": 3, "6M": 6, "1Y": 12, "3Y": 36, "5Y": 60 };
const priceFormat = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const volumeFormat = new Intl.NumberFormat("en-IN");
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

function format(value, formatter = priceFormat) {
  return value != null && Number.isFinite(Number(value)) ? formatter.format(value) : "—";
}

function hasQuote(quote) {
  return Number(quote?.Price ?? quote?.price) > 0;
}

function Quote({ exchange, quote, canSwitch, onSwitch }) {
  const [expanded, setExpanded] = useState(false);
  const change = quote?.PriceDiff ?? quote?.Pricediff;
  const direction = change > 0 ? styles.up : change < 0 ? styles.down : "";
  const metrics = [
    ["Open", quote?.open_Price ?? quote?.Open_Price],
    ["Previous close", quote?.Oldprice ?? quote?.OldPrice],
    ["Day high", quote?.High_Price],
    ["Day low", quote?.Low_Price],
    ["52-week high", quote?.HI_52_WK],
    ["52-week low", quote?.LO_52_WK],
    ["Volume", quote?.Volume, volumeFormat],
  ];

  return (
    <section className={styles.quote} aria-label="Stock quote">
      <div className={styles.latest}>
        {canSwitch ? (
          <div className={styles.switches} role="group" aria-label="Exchange">
            {["nse", "bse"].map((code) => (
              <button key={code} type="button" aria-pressed={exchange === code}
                onClick={() => onSwitch(code)}>{code.toUpperCase()}</button>
            ))}
          </div>
        ) : <span className={styles.badge}>{exchange.toUpperCase()}</span>}
        {hasQuote(quote) ? (
          <>
            <strong className="fs-4">₹{format(quote.Price ?? quote.price)}</strong>
            {change != null && (
              <span className={direction}>
                {change > 0 ? "+" : ""}{format(change)}
                {quote.change != null && ` (${format(quote.change)}%)`}
              </span>
            )}
            {quote.Upd_Time && (
              <small>As of {quote.Upd_Time.slice(0, 16).replace("T", " ")} IST</small>
            )}
          </>
        ) : <span>Latest quote unavailable</span>}
      </div>
      {hasQuote(quote) && (
        <>
          <button type="button" className={styles.details} aria-expanded={expanded}
            aria-controls="quote-metrics" onClick={() => setExpanded(!expanded)}>
            Price details <ChevronDown size={16} aria-hidden="true" />
          </button>
          <dl id="quote-metrics" className={styles.metrics}>
            {metrics.map(([name, value, formatter]) => (
              <div key={name}><dt>{name}</dt><dd>{format(value, formatter)}</dd></div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}

const CandlePlot = lazy(async () => {
  const { CandlestickSeries, ColorType, createChart, HistogramSeries } = await import("lightweight-charts");

  function Plot({ bars, range, onSelect, label }) {
    const container = useRef(null);
    const chartRef = useRef(null);

    useEffect(() => {
      const element = container.current;
      const chart = createChart(element, {
        autoSize: true,
        layout: { background: { type: ColorType.Solid, color: "transparent" } },
        rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.05 } },
        timeScale: {
          borderVisible: false,
          fixLeftEdge: true,
          fixRightEdge: true,
          lockVisibleTimeRangeOnResize: true,
        },
        handleScroll: { vertTouchDrag: false },
      });
      chartRef.current = chart;
      const candles = chart.addSeries(CandlestickSeries, { borderVisible: false });
      const volume = chart.addSeries(HistogramSeries, {
        priceFormat: { type: "volume" },
        priceLineVisible: false,
        lastValueVisible: false,
      }, 1);
      chart.panes()[0].setStretchFactor(4);
      chart.panes()[1].setStretchFactor(1);
      volume.priceScale().applyOptions({ scaleMargins: { top: 0.1, bottom: 0 } });
      candles.setData(bars);

      function applyTheme() {
        const theme = getComputedStyle(element);
        const up = theme.getPropertyValue("--positive").trim();
        const down = theme.getPropertyValue("--negative").trim();
        const grid = { color: theme.getPropertyValue("--chart-grid").trim() };
        chart.applyOptions({
          layout: { textColor: theme.color },
          grid: { vertLines: grid, horzLines: grid },
        });
        candles.applyOptions({ upColor: up, downColor: down, wickUpColor: up, wickDownColor: down });
        volume.setData(bars.map(({ time, open, close, volume }) => ({
          time, value: volume, color: (close >= open ? up : down) + "80",
        })));
      }
      applyTheme();
      const observer = new MutationObserver(applyTheme);
      observer.observe(document.documentElement, { attributeFilter: ["data-theme", "data-contrast"] });
      chart.subscribeCrosshairMove(({ logical }) => onSelect(bars[logical] ?? null));

      return () => {
        observer.disconnect();
        chart.remove();
        chartRef.current = null;
      };
    }, [bars, onSelect]);

    useEffect(() => {
      onSelect(null);
      const start = rangeStart(bars, range.months);
      chartRef.current.timeScale().setVisibleLogicalRange({
        from: start,
        to: bars.length - 1,
      });
    }, [bars, range, onSelect]);

    return <div ref={container} className={styles.plot} role="img" aria-label={label} />;
  }

  return { default: Plot };
});

function ChartHistory({ stock, exchange, quote, interval, range }) {
  const [rows, setRows] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState(null);
  const days = useMemo(() => rows?.length ? dailyCandles(rows, quote) : [], [rows, quote]);
  const bars = useMemo(() => aggregateCandles(days, interval), [days, interval]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const params = new URLSearchParams({ coCode: stock.coCode, exchange, mode: "h", unit: "Y", value: "5" });
      try {
        const response = await fetch(`/api/stocks/stock-chart?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Chart request failed");
        const { data } = await response.json();
        if (!controller.signal.aborted) setRows(Array.isArray(data) ? data : []);
      } catch {
        if (!controller.signal.aborted) setRows(false);
      }
    }
    load();
    return () => controller.abort();
  }, [stock.coCode, exchange, attempt]);

  if (rows === null) return <LoadingChart />;
  if (!bars.length) {
    return (
      <div className={styles.message} role="status">
        {rows === false ? "Unable to load the chart." : "No price history available."}
        <button type="button" className="btn btn-sm btn-outline-primary"
          onClick={() => { setRows(null); setAttempt(attempt + 1); }}>Retry</button>
      </div>
    );
  }

  const bar = selected ?? bars.at(-1);
  return (
    <>
      <div className={styles.legend}>
        <strong>{dateFormat.format(new Date(bar.time))}</strong>
        <span>Open <b>{format(bar.open)}</b></span>
        <span>High <b>{format(bar.high)}</b></span>
        <span>Low <b>{format(bar.low)}</b></span>
        <span>Close <b className={bar.close >= bar.open ? styles.up : styles.down}>{format(bar.close)}</b></span>
        <span>Vol <b>{format(bar.volume, volumeFormat)}</b></span>
      </div>
      <Suspense fallback={<LoadingChart />}>
        <CandlePlot bars={bars} range={range} onSelect={setSelected}
          label={`${stock.symbol} on ${exchange.toUpperCase()}, ${interval} candlesticks and volume`} />
      </Suspense>
    </>
  );
}

export default function TechnicalChart({ stock, quotes }) {
  const [exchange, setExchange] = useState(
    !hasQuote(quotes.nse) && hasQuote(quotes.bse) ? "bse" : "nse",
  );
  const [interval, setIntervalValue] = useState("daily");
  const [range, setRange] = useState({ months: 6 });
  const panel = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const fullscreenLabel = expanded ? "Exit fullscreen" : "Enter fullscreen";

  useEffect(() => {
    function syncFullscreen() {
      setExpanded(document.fullscreenElement === panel.current);
    }
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  function exitFullscreen() {
    if (document.fullscreenElement === panel.current) {
      document.exitFullscreen().catch(() => setExpanded(document.fullscreenElement === panel.current));
    } else {
      setExpanded(false);
    }
  }

  useEffect(() => {
    if (!expanded) return;
    function handleEscape(event) {
      if (event.key === "Escape") exitFullscreen();
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [expanded]);

  function toggleFullscreen() {
    if (expanded) {
      exitFullscreen();
    } else if (document.fullscreenEnabled && panel.current.requestFullscreen) {
      // Use the full browser viewport if native fullscreen is denied.
      panel.current.requestFullscreen().catch(() => setExpanded(true));
    } else {
      setExpanded(true);
    }
  }

  return (
    <>
      <Quote exchange={exchange} quote={quotes[exchange]} onSwitch={setExchange}
        canSwitch={hasQuote(quotes.nse) && hasQuote(quotes.bse)} />
      <section ref={panel} className={styles.panel} data-expanded={expanded} aria-label="Technical chart">
        <div className={styles.toolbar}>
          <h2><ChartCandlestick size={21} aria-hidden="true" />
            {expanded ? `${stock.symbol} · ${exchange.toUpperCase()}` : "Technical Chart"}
          </h2>
          <div className={styles.switches} role="group" aria-label="Date range">
            {Object.entries(ranges).map(([name, months]) => (
              <button key={name} type="button" aria-pressed={range.months === months}
                onClick={() => setRange({ months })}>{name}</button>
            ))}
          </div>
          <select className={styles.interval} aria-label="Candle interval" value={interval}
            onChange={(event) => setIntervalValue(event.target.value)}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
          <button type="button" className={styles.icon} title="Reset zoom" aria-label="Reset zoom"
            onClick={() => setRange({ ...range })}>
            <RotateCcw size={16} aria-hidden="true" />
          </button>
          <button type="button" className={styles.icon} title={fullscreenLabel}
            aria-label={fullscreenLabel} onClick={toggleFullscreen}>
            {expanded ? <Shrink size={16} aria-hidden="true" /> : <Expand size={16} aria-hidden="true" />}
          </button>
        </div>
        <ChartHistory key={exchange} stock={stock} exchange={exchange}
          quote={quotes[exchange]} interval={interval} range={range} />
        <div className={styles.caption}>
          <span>{exchange.toUpperCase()} · Prices in INR · Drag to pan, scroll or pinch to zoom</span>
          <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">
            Lightweight Charts™ © 2026 TradingView, Inc.
          </a>
        </div>
      </section>
    </>
  );
}

// The stock service supplies exchange-local dates. Keep the session date
// independent of the visitor's timezone and only plot complete OHLC bars.
function candle(date, open, high, low, close, volume) {
  const time = String(date ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(time) || !Number.isFinite(Date.parse(time))) return null;
  const values = [open, high, low, close].map(Number);
  if (!values.every((n) => Number.isFinite(n) && n > 0)) return null;
  const [o, h, l, c] = values;
  if (h < Math.max(o, c) || l > Math.min(o, c)) return null;
  return {
    time, open: o, high: h, low: l, close: c,
    volume: Number.isFinite(Number(volume)) && Number(volume) >= 0 ? Number(volume) : 0,
  };
}

function dailyCandles(rows, quote) {
  const sessions = new Map();
  for (const row of rows) {
    const bar = candle(row.upd_Date, row.Open, row.High, row.Low, row.price, row.volume);
    if (bar && !sessions.has(bar.time)) sessions.set(bar.time, bar);
  }
  const latest = candle(
    quote?.Upd_Time, quote?.open_Price ?? quote?.Open_Price,
    quote?.High_Price, quote?.Low_Price, quote?.Price ?? quote?.price, quote?.Volume,
  );
  const bars = [...sessions.values()].sort((a, b) => a.time.localeCompare(b.time));
  // History typically ends at yesterday's close. Never add the same day twice.
  if (latest && (!bars.length || latest.time > bars.at(-1).time)) bars.push(latest);
  return bars;
}

function periodKey(time, interval) {
  if (interval === "monthly") return time.slice(0, 7);
  const date = new Date(time);
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  return date.getTime() - daysSinceMonday * 86400000;
}

function aggregateCandles(days, interval) {
  if (interval === "daily") return days;
  const bars = [];
  let previous;
  for (const day of days) {
    const key = periodKey(day.time, interval);
    if (key !== previous) {
      bars.push({ ...day });
      previous = key;
    } else {
      const bar = bars.at(-1);
      bar.high = Math.max(bar.high, day.high);
      bar.low = Math.min(bar.low, day.low);
      bar.close = day.close;
      bar.volume += day.volume;
    }
  }
  return bars;
}

function rangeStart(bars, months) {
  const last = new Date(bars.at(-1).time);
  const day = last.getUTCDate();
  last.setUTCDate(1);
  last.setUTCMonth(last.getUTCMonth() - months);
  const endOfMonth = new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 0));
  last.setUTCDate(Math.min(day, endOfMonth.getUTCDate()));
  const start = last.toISOString().slice(0, 10);
  return bars.findIndex((bar) => bar.time >= start);
}
