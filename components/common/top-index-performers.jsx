"use client";

import { useEffect, useRef, useState } from "react";
import { LayoutLink as Link } from "../layout-link";

const tabs = [
  { label: "Nifty 50", index: "nifty-50" },
  { label: "Bank Nifty", index: "nifty-bank" },
  { label: "Sensex", index: "bse-sensex" },
  // { label: "Nifty Pharma", index: "nifty-pharma" },
];
const priceFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function TopIndexPerformers() {
  const sectionRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!window.IntersectionObserver || !sectionRef.current) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/screeners?index=${activeTab.index}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : { data: [] }))
      .then((result) => setRows(Array.isArray(result?.data) ? result.data : []))
      .catch(() => {
        if (!controller.signal.aborted) setRows([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [activeTab, visible]);

  return (
    <section
      ref={sectionRef}
      className="overflow-hidden rounded-3 border bg-body"
      aria-label="Index top performers"
    >
      <header
        className="px-3 py-3 text-white"
        style={{ backgroundColor: "#102344" }}
      >
        <h2 className="h6 fw-bold mb-0">Quick View</h2>
        <p className="small mb-0 text-secondary">
          <small>Track stocks with the highest gains today.</small>
        </p>
      </header>
      <nav
        className="nav d-flex flex-nowrap align-items-center gap-1 border-bottom px-2 py-2"
        role="tablist"
        aria-label="Select index"
      >
        {tabs.map((tab) => {
          const active = activeTab.index === tab.index;
          return (
            <button
              key={tab.index}
              type="button"
              role="tab"
              aria-selected={active}
              className={`flex-fill btn btn-sm rounded-3 px-1 py-1 text-wrap text-center lh-sm ${active ? "fw-semibold text-white" : "border-0 text-body-secondary"}`}
              style={{
                fontSize: "0.75rem",
                ...(active
                  ? { backgroundColor: "#102344", borderColor: "#102344" }
                  : {}),
              }}
              onClick={() => setActiveTab(tab)}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
      <div className="px-3" aria-live="polite" aria-busy={loading}>
        {loading ? (
          <p className="small text-secondary my-3">Loading performers…</p>
        ) : rows.length ? (
          <ol className="list-unstyled mb-0">
            {rows.slice(0, 5).map((row, index) => {
              const symbol = row.symbol || row.name || "";
              const percent = Number(row.percent);
              const price = Number(row.price);
              return (
                <li className="border-bottom" key={`${symbol}-${index}`}>
                  <Link
                    href={`/share-price/${toStockSlug(symbol)}`}
                    className="d-flex align-items-center justify-content-between gap-2 py-2 text-decoration-none"
                    aria-label={`View ${symbol} share details`}
                  >
                    <span className="d-flex flex-column flex-grow-1 overflow-hidden">
                      <span className="small fw-bold text-body text-truncate">
                        {symbol}
                      </span>
                      {/* <span className="small text-secondary text-truncate">
                          {row.name || symbol}
                        </span> */}
                    </span>
                    <span className="d-flex flex-column flex-shrink-0 text-end">
                      <span className="small fw-bold text-body">
                        {Number.isFinite(price)
                          ? `₹${priceFormatter.format(price)}`
                          : "—"}
                      </span>
                      <span
                        className={`small ${percent < 0 ? "text-danger" : "text-success"}`}
                      >
                        {percent > 0 ? "+" : ""}
                        {Number.isFinite(percent) ? percent.toFixed(2) : "0.00"}
                        %
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="small text-secondary my-3">
            No performer data available.
          </p>
        )}
        <div className="text-center py-2">
          <Link
            href={`/indices/${activeTab.index}`}
            className="small text-primary text-decoration-none fw-semibold"
          >
            View more <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function toStockSlug(value) {
  return String(value || "stock")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
