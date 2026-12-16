"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Chart from "chart.js/auto";

export default function PriceHistoryChart({ rows }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const themeVersion = useChartThemeVersion();
  const chartRows = useMemo(
    () => (Array.isArray(rows) ? rows.slice().reverse() : []),
    [rows],
  );

  useEffect(() => {
    if (!canvasRef.current || !chartRows.length) {
      return undefined;
    }

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const theme = getChartThemeColors();

    chartRef.current = new Chart(canvasRef.current, {
      data: {
        labels: chartRows.map((row) => row.shortDate),
        datasets: [
          {
            type: "bar",
            label: "Volume (Cr)",
            data: chartRows.map((row) => row.volumeCr),
            backgroundColor: "#4f66c4",
            borderWidth: 0,
            yAxisID: "volume",
            order: 2,
          },
          {
            type: "line",
            label: "Price (Rs)",
            data: chartRows.map((row) => row.priceValue),
            borderColor: "#ff8500",
            backgroundColor: "#ff8500",
            borderWidth: 2,
            pointBackgroundColor: "#ff8500",
            pointBorderColor: "#ff8500",
            pointRadius: 3,
            tension: 0.25,
            yAxisID: "price",
            order: 1,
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
            position: "top",
            labels: {
              boxWidth: 42,
              color: theme.text,
              font: { size: 12 },
            },
          },
          tooltip: {
            callbacks: {
              label(context) {
                const label = context.dataset.label || "";
                const value = Number(context.parsed.y);

                if (!Number.isFinite(value)) {
                  return label;
                }

                return `${label}: ${value.toLocaleString("en-IN", {
                  maximumFractionDigits: 2,
                })}`;
              },
            },
            backgroundColor: theme.tooltipBg,
            bodyColor: theme.bodyText,
            borderColor: theme.border,
            borderWidth: 1,
            titleColor: theme.bodyText,
          },
        },
        scales: {
          x: {
            grid: {
              color: theme.grid,
            },
            ticks: {
              color: theme.text,
              maxRotation: 45,
              minRotation: 45,
            },
          },
          volume: {
            beginAtZero: true,
            position: "left",
            title: {
              display: true,
              text: "Volume (Cr)",
              color: theme.text,
            },
            grid: {
              color: theme.grid,
            },
            ticks: {
              color: theme.text,
            },
          },
          price: {
            position: "right",
            title: {
              display: true,
              text: "Price (Rs)",
              color: theme.text,
            },
            grid: {
              drawOnChartArea: false,
            },
            ticks: {
              color: theme.text,
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [chartRows, themeVersion]);

  if (!chartRows.length) {
    return (
      <div className="d-flex align-items-center justify-content-center h-100 text-secondary small">
        Chart data is currently unavailable.
      </div>
    );
  }

  return (
    <div
      className="flex-grow-1 position-relative"
      style={{ minHeight: 245, minWidth: 320, flexBasis: 0 }}
    >
      <canvas aria-label="Price history chart" ref={canvasRef} />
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
      bodyText: "#212529",
      border: "#dee2e6",
      grid: "rgba(108, 117, 125, 0.22)",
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
    grid:
      (isDark && "rgba(191, 204, 218, 0.14)") ||
      styles.getPropertyValue("--bs-border-color-translucent").trim() ||
      "rgba(108, 117, 125, 0.22)",
    text:
      (isDark && pageMuted) ||
      styles.getPropertyValue("--bs-secondary-color").trim() || "#6c757d",
    tooltipBg:
      (isDark && pagePanel) ||
      styles.getPropertyValue("--bs-body-bg").trim() ||
      "#ffffff",
  };
}
