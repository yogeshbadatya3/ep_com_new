"use client";

import LeadForm from "../../../components/LeadForm";
import { LayoutLink as Link } from "../../../components/layout-link";
import { useEffect, useRef, useState } from "react";

const performerTabs = [
  { label: "Nifty 50", index: "nifty-50" },
  { label: "Bank Nifty", index: "nifty-bank" },
  { label: "Sensex", index: "bse-sensex" },
];

export default function FiiDiiSidebar() {
  return (
    <div className="d-grid gap-3">
      <TopIndexPerformers />
      <IntradayTradersCard />
      <LeadForm source="FIIDII" page="fii-dii-data" layout="sidebar" />
    </div>
  );
}

function TopIndexPerformers() {
  const sectionRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(performerTabs[0]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Below xl the sidebar follows the full table and article.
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

    fetch(`/api/screeners?index=${activeIndex.index}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : { data: [] }))
      .then((result) => {
        if (!controller.signal.aborted) setRows(Array.isArray(result?.data) ? result.data : []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setRows([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [activeIndex, visible]);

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
        <h2 className="h6 fw-bold mb-0">Top performers today</h2>
        <p className="small mb-0 text-white-50">
          Track stocks with the highest gains today.
        </p>
      </header>

      <nav
        className="nav d-flex flex-nowrap gap-3 border-bottom w-100 overflow-x-auto px-3"
        role="tablist"
        aria-label="Select index"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {performerTabs.map((tab) => (
          <button
            className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 border-top-0 border-start-0 border-end-0 px-0 py-2 fs-6 bg-transparent ${
              activeIndex.index === tab.index
                ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
                : "text-body-secondary fw-normal"
            }`}
            type="button"
            role="tab"
            aria-selected={activeIndex.index === tab.index}
            key={tab.index}
            onClick={() => setActiveIndex(tab)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="p-3" style={{ minHeight: "12.5rem" }} aria-live="polite" aria-busy={loading}>
        {loading ? (
          <p className="small text-secondary mb-0">Loading performers…</p>
        ) : rows.length ? (
          <div className="row g-2">
            {rows.slice(0, 2).map((row, index) => (
              <div className="col-6" key={`${row.symbol}-${index}`}>
                <PerformerCard row={row} />
              </div>
            ))}
            {rows.slice(2, 5).map((row, index) => (
              <div className="col-4" key={`${row.symbol}-${index + 2}`}>
                <PerformerCard row={row} />
              </div>
            ))}
          </div>
        ) : (
          <p className="small text-secondary mb-0">
            No performer data available.
          </p>
        )}
        <div className="d-flex justify-content-center mt-2">
          <Link
            href={`/indices/${activeIndex.index}`}
            className="small fw-semibold text-primary text-decoration-none"
            aria-label={`View more ${activeIndex.label} index details`}
          >
            View more <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function PerformerCard({ row }) {
  const tileBackground =
    row.percent > 0
      ? "bg-success bg-opacity-10"
      : row.percent < 0
        ? "bg-danger bg-opacity-10"
        : "bg-body-secondary";
  const percentageClass =
    row.percent > 0
      ? "text-success"
      : row.percent < 0
        ? "text-danger"
        : "text-secondary";

  return (
    <Link
      href={`/share-price/${toStockSlug(row.symbol || row.name)}`}
      className={`d-flex h-100 flex-column justify-content-between rounded-2 p-2 text-decoration-none ${tileBackground}`}
      aria-label={`View ${row.symbol || row.name} share details`}
    >
      <p className={`fs-6 fw-bold lh-1 mb-2 ${percentageClass}`}>
        {row.percent > 0 ? "+" : ""}
        {row.percent.toFixed(2)}%
      </p>
      <p
        className="small text-uppercase mb-0 text-body text-truncate"
        style={{ maxWidth: "80px" }}
      >
        {row.symbol || "—"}
      </p>
    </Link>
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

function IntradayTradersCard() {
  return (
    <div className="d-grid gap-3">
      <section
        className="rounded-4 p-3 text-white"
        style={{
          background: "linear-gradient(120deg, #0b2a5b 0%, #1266ed 100%)",
        }}
        aria-labelledby="intraday-traders-title"
      >
        <p className="small mb-1">Intraday Traders app</p>
        <h2 id="intraday-traders-title" className="h6 fw-bold mb-2">
          Trading today? Get research calls and market alerts
        </h2>
        <div className="d-flex flex-wrap gap-1 mb-3">
          {[
            "Analyst research",
            "Real-time alerts",
            "Trade levels",
            "Research history",
          ].map((item) => (
            <span
              className="badge rounded-pill text-white fw-normal"
              style={{ backgroundColor: "rgba(255, 255, 255, 0.25)" }}
              key={item}
            >
              {item}
            </span>
          ))}
        </div>
        <Link
          href="https://idt.equitypandit.in"
          className="btn btn-light w-100 fw-bold text-primary"
        >
          Explore the app
        </Link>
      </section>
    </div>
  );
}
