"use client";

import { IndianRupee } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const MARKET_PULSE_COLORS = [
  "#f63759",
  "#ff8548",
  "#f7c347",
  "#8dd269",
  "#16af79",
];
const badgeColors = {
  "-1": "danger",
  0: "warning",
  1: "success",
};

function MarketPulseGauge({ trend }) {
  const canvasRef = useRef(null);
  const [Chart, setChart] = useState(null);
  const level = Number(trend?.level);

  // On phones the gauge follows the entire feed. Keep its canvas in the
  // layout, but only load Chart.js when the gauge approaches the viewport.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let observer;
    function loadChart() {
      observer?.disconnect();
      import("chart.js/auto")
        .then(({ default: ChartJS }) => {
          if (!disposed) setChart(() => ChartJS);
        })
        .catch(() => {
          // The sentiment and score below remain readable without the chart.
        });
    }
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) loadChart();
      }, { rootMargin: "300px" });
      observer.observe(canvas);
    } else {
      loadChart();
    }
    return () => {
      disposed = true;
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !Chart) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let needleAnimationFrame = null;
    const needleAnimationStartTime = performance.now();

    const gauge = {
      id: "marketPulseGauge",
      beforeDatasetDraw(chart, { meta }) {
        const { ctx } = chart;
        ctx.save();
        ctx.lineCap = "butt";

        meta.data.forEach((arc, index) => {
          const { x, y, innerRadius, outerRadius, startAngle, endAngle } = arc;
          const thickness = outerRadius - innerRadius;
          const radius = (outerRadius + innerRadius) / 2;
          if (thickness <= 0 || endAngle <= startAngle) return;

          const isFirst = index === 0;
          const isLast = index === meta.data.length - 1;
          // Overlap adjacent strokes by one canvas pixel to cover anti-aliased seams.
          const strokeEnd = isLast ? endAngle : endAngle + 1 / radius;
          const color = MARKET_PULSE_COLORS[index];
          ctx.beginPath();
          ctx.arc(x, y, radius, startAngle, strokeEnd);
          ctx.lineWidth = thickness;
          ctx.strokeStyle = color;
          ctx.stroke();

          if (isFirst || isLast) {
            const capAngle = isFirst ? startAngle : endAngle;
            ctx.beginPath();
            ctx.arc(
              x + Math.cos(capAngle) * radius,
              y + Math.sin(capAngle) * radius,
              thickness / 2,
              0,
              Math.PI * 2,
            );
            ctx.fillStyle = color;
            ctx.fill();
          }
        });

        ctx.restore();
        return false;
      },
      afterDraw(chart) {
        const arcs = chart.getDatasetMeta(0).data;
        const arc = arcs[level - 1];
        if (!arc) return;

        const { x, y, outerRadius } = arc;
        const firstArc = arcs[0];
        if (!firstArc) return;
        const startAngle = firstArc.startAngle;
        const targetAngle = (arc.startAngle + arc.endAngle) / 2;
        const progress = reduceMotion
          ? 1
          : Math.min((performance.now() - needleAnimationStartTime) / 900, 1);
        const easedProgress = 1 - (1 - progress) ** 2;
        const angle = startAngle + (targetAngle - startAngle) * easedProgress;
        const length = outerRadius * 0.74;
        const perpendicularX = -Math.sin(angle) * 3;
        const perpendicularY = Math.cos(angle) * 3;
        const { ctx } = chart;
        const isDark = document.documentElement.dataset.theme === "dark";
        const needleColor = isDark ? "#ffffff" : "#172033";

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x + perpendicularX, y + perpendicularY);
        ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
        ctx.lineTo(x - perpendicularX, y - perpendicularY);
        ctx.closePath();
        ctx.fillStyle = needleColor;
        ctx.fill();

        for (const [radius, color] of [
          [5, needleColor],
          [2.5, isDark ? "#07111f" : "#fff"],
          [1, needleColor],
        ]) {
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        }
        ctx.restore();

        if (progress < 1 && needleAnimationFrame === null) {
          needleAnimationFrame = requestAnimationFrame(() => {
            needleAnimationFrame = null;
            chart.draw();
          });
        }
      },
    };

    const chart = new Chart(canvas, {
      type: "doughnut",
      data: {
        datasets: [
          {
            data: MARKET_PULSE_COLORS.map(() => 1),
            backgroundColor: MARKET_PULSE_COLORS,
            borderWidth: 0,
            hoverOffset: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        rotation: 270,
        circumference: 180,
        cutout: "88%",
        layout: { padding: { top: 6, right: 2, bottom: 8, left: 2 } },
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
      },
      plugins: [gauge],
    });

    const themeObserver = new MutationObserver(() => chart.draw());
    themeObserver.observe(document.documentElement, {
      attributeFilter: ["data-theme"],
    });

    return () => {
      themeObserver.disconnect();
      if (needleAnimationFrame !== null) {
        cancelAnimationFrame(needleAnimationFrame);
      }
      chart.destroy();
    };
  }, [Chart, level]);

  return (
    <div className="ratio mt-1" style={{ "--bs-aspect-ratio": "55%" }}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Market sentiment: ${trend?.label || "Unavailable"}`}
      />
    </div>
  );
}

function quoteRow(name, quote) {
  return {
    name,
    label: quote?.label,
    trend: quote?.trend,
    detail: [quote?.ltp, quote?.change != null ? `${quote.change}%` : null]
      .filter((value) => value != null)
      .join(" · "),
  };
}

function getMarketRows({
  nifty50,
  niftyBank,
  marketBreadth,
  indiaVIX,
  cashFiiDii,
}) {
  return [
    quoteRow("Nifty Trend", nifty50),
    quoteRow("Bank Nifty Trend", niftyBank),
    {
      name: "Market Breadth",
      label: marketBreadth?.label,
      trend: marketBreadth?.trend,
      detail: [
        [marketBreadth?.advancing, "advancers"],
        [marketBreadth?.declining, "decliners"],
        [marketBreadth?.flat, "flat"],
      ]
        .filter(([count]) => count != null)
        .map(([count, label]) => `${count} ${label}`)
        .join(" · "),
    },
    quoteRow("India VIX", indiaVIX),
    {
      name: "FII Activity",
      label: cashFiiDii?.cashFiiNetLabel,
      trend: cashFiiDii?.cashFiiNetTrend,
      detail:
        cashFiiDii?.cashFiiNet != null ? `${cashFiiDii.cashFiiNet} Cr` : "",
    },
    {
      name: "DII Activity",
      label: cashFiiDii?.cashDiiNetLabel,
      trend: cashFiiDii?.cashDiiNetTrend,
      detail:
        cashFiiDii?.cashDiiNet != null ? `${cashFiiDii.cashDiiNet} Cr` : "",
    },
  ].filter(({ detail, label }) => detail || label);
}

const IDT_URL = "https://idt.equitypandit.in/";

const tradeLinks = [
  {
    title: "Live Options Trades",
    icon: <i className="fa-solid fa-bolt" />,
    color: "text-warning bg-warning-subtle",
  },
  {
    title: "Cash Intraday Trades",
    icon: <IndianRupee size="1em" strokeWidth={2.75} />,
    color: "text-primary bg-primary-subtle",
  },
  {
    title: "Stock Futures Trades",
    icon: <i className="fa-solid fa-chart-line" />,
    color: "text-success bg-success-subtle",
  },
];

export function MarketPulseCard({ data, loading = false }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const trend = data?.trend;
  const sentimentColor =
    trend?.level < 3 ? "danger" : trend?.level > 3 ? "success" : "warning";

  return (
    <section className="card rounded-3" aria-label="Market Pulse">
      <div className="">
        <h2 className="fs-6 fw-bold mb-1">
          Market Pulse <span className="badge text-bg-warning ms-1">NEW</span>
        </h2>
        <p className="small text-body-secondary mb-0">
          <small>Everything you need before you take a trade</small>
        </p>
        {data ? (
          <>
            <MarketPulseGauge trend={trend} />
            <div
              className="d-flex justify-content-between small text-body-secondary"
              aria-hidden="true"
            >
              <small>BEARISH</small>
              <small>BULLISH</small>
            </div>
            <div
              className={`text-center mt-2 fw-bold ${sentimentColor === "danger" ? "text-danger" : `text-${sentimentColor}-emphasis`}`}
            >
              <small>{trend.label}</small>
            </div>
            <p className="small text-center text-body-secondary mb-1">
              Overall market sentiment
              {trend.score != null && ` · ${trend.score} score`}
            </p>
            <details
              className="mt-2"
              onToggle={(event) => setDetailsOpen(event.currentTarget.open)}
            >
              <summary className="d-flex align-items-center justify-content-between gap-2 text-start small fw-semibold bg-danger bg-opacity-10 text-danger-emphasis px-3 py-2 rounded-4 mb-2">
                <span>What is behind the meter</span>
                <i
                  className={`fa-solid ${detailsOpen ? "fa-chevron-up" : "fa-chevron-down"}`}
                  aria-hidden="true"
                />
              </summary>
              {getMarketRows(data).map(({ name, detail, label, trend }) => {
                const color = badgeColors[trend] ?? "secondary";
                return (
                  <div
                    key={name}
                    className="d-flex align-items-center justify-content-between gap-2 border-top pt-2 pb-2"
                  >
                    <div>
                      <div className="small fw-semibold">{name}</div>
                      {detail && (
                        <div className="small text-body-secondary">
                          {detail}
                        </div>
                      )}
                    </div>
                    {label && (
                      <span
                        className={`badge rounded-pill text-wrap bg-${color}-subtle ${color === "danger" ? "text-danger" : `text-${color}-emphasis`}`}
                      >
                        {label}
                      </span>
                    )}
                  </div>
                );
              })}
            </details>
            <nav className="d-grid gap-2 mt-2" aria-label="Trade categories">
              {tradeLinks.map(({ title, icon, color }) => (
                <a
                  key={title}
                  href={IDT_URL}
                  target="_blank"
                  rel="noopener"
                  className="d-flex align-items-center gap-2 rounded-3 border bg-body-tertiary p-2 text-body text-decoration-none"
                >
                  <span
                    className={`d-inline-flex align-items-center justify-content-center flex-shrink-0 rounded-2 ${color}`}
                    style={{ width: 32, height: 32 }}
                    aria-hidden="true"
                  >
                    {icon}
                  </span>
                  <span className="small fw-semibold">{title}</span>
                </a>
              ))}
            </nav>
            <a
              href="http://launch.equitypandit.in/platform.php"
              target="_blank"
              rel="noopener"
              className="btn btn-sm w-100 rounded-3 d-flex align-items-center justify-content-center gap-1 mt-2 px-2 py-2 text-nowrap text-dark"
              style={{ background: "linear-gradient(#f69535, #db872c)" }}
            >
              <small>
                <i className="fa-solid fa-bolt me-2" aria-hidden="true" />
                Get Live Index Option Trades
              </small>
            </a>
          </>
        ) : (
          <p className="small text-body-secondary mt-2 mb-0" role="status">
            {loading
              ? "Loading Market Pulse…"
              : "Market Pulse is temporarily unavailable."}
          </p>
        )}
      </div>
    </section>
  );
}
