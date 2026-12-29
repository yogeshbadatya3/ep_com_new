"use client";

import React from "react";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { PageHeader } from "../../../components/page-header";
import { HeaderSearch } from "../../../components/header-search";
import { HomeAdBanner } from "../../../components/home-ad-banner";

const POPULAR_SCREENERS = [
  {
    label: "Penny Stocks",
    href: "/screener/penny-stocks-list-in-india",
    description: "Stocks trading at low price with high potential.",
    icon: "fa-solid fa-coins",
    bg: "#eef1f6",
    color: "#d97706",
  },
  {
    label: "Most Active Stocks Today",
    href: "screener/most-active-stocks",
    description: "Explore stocks with highest trading activity today.",
    icon: "fa-solid fa-chart-line",
    bg: "#e8f1fd",
    color: "#3b82f6",
  },
  {
    label: "Top Gainers Today",
    href: "/screener/top-gainers",
    description: "Discover top performing stocks gaining the most.",
    icon: "fa-solid fa-arrow-trend-up",
    bg: "#e6f7ee",
    color: "#16a34a",
  },
  {
    label: "Top Losers Today",
    href: "/screener/top-losers",
    description: "Track stocks that declined the most today.",
    icon: "fa-solid fa-arrow-trend-down",
    bg: "#fdecec",
    color: "#dc2626",
  },
  {
    label: "52 Week High Stocks",
    href: "/screener/52-week-high-stocks",
    description: "Stocks near their 52 week high levels.",
    icon: "fa-solid fa-chart-column",
    bg: "#e6f7ee",
    color: "#16a34a",
  },
  {
    label: "52 Week Low Stocks",
    href: "/screener/52-week-low-stocks",
    description: "Stocks near their 52 week low levels.",
    icon: "fa-solid fa-chart-bar",
    bg: "#fdecec",
    color: "#dc2626",
  },
  {
    label: "Stocks Below 20 Rs",
    href: "/screener/stocks-under-20-rs",
    description: "Find quality stocks trading below 20 rupees.",
    badge: "20",
    bg: "#f1ecfb",
    color: "#7c3aed",
  },
  {
    label: "Stocks Below 10 Rs",
    href: "/screener/stocks-under-10-rs",
    description: "Explore stocks trading below 10 rupees.",
    badge: "10",
    bg: "#fdf3e0",
    color: "#d97706",
  },
];

export function StockFact({ popularStocks = [] }) {
  const breadcrumbs = [
    { label: "Home", href: "/" },
    // /stock-analysis does not exist; this page is /stockfact
    { label: "Stock Analysis", href: "/stockfact" },
  ];

  return (
    <BootstrapPageShell>
      <div className="row g-3 align-items-start">
        <div className="col-12">
          <div className="rounded-3">
            {/* ─── HERO SECTION ─────────────────────────────────────── */}
            <div
              className="position-relative overflow-hidden d-flex align-items-center"
              style={{
                // background: "#0b1220",
                minHeight: "480px",
              }}
            >
              {/* Left candlesticks */}
              {/* <img
                src="/images/stockfact/stockfact1.png"
                alt="Candlestick chart illustration"
                aria-hidden="true"
                className="position-absolute d-none d-md-block"
                style={{
                  left: 0,
                  bottom: 0,
                  height: "92%",
                  width: "auto",
                  maxWidth: "46%",
                  objectFit: "contain",
                  objectPosition: "left bottom",
                  opacity: 0.38,
                  pointerEvents: "none",
                  zIndex: 0,
                }}
              /> */}

              {/* Right chart */}
              {/* <img
                src="/images/stockfact/stockfact2.png"
                alt="Stock price chart illustration"
                aria-hidden="true"
                className="position-absolute d-none d-md-block"
                style={{
                  right: 0,
                  top: "12%",
                  height: "78%",
                  width: "auto",
                  maxWidth: "40%",
                  objectFit: "contain",
                  objectPosition: "right center",
                  opacity: 0.36,
                  pointerEvents: "none",
                  zIndex: 0,
                }}
              /> */}

              {/* Center content */}
              <div
                className="container position-relative text-center"
                style={{ zIndex: 1 }}
              >
                <div className="mx-auto" style={{ maxWidth: "640px" }}>
                  {/* Title */}
                  <h1
                    className="fw-bold fs-1 lh-sm mb-3"
                    style={{
                      letterSpacing: "1.2px",
                    }}
                  >
                    <span className="text-primary opacity-75">Stock Analysis</span>{" "}
                    <span className="text-body-emphasis">Made Simple</span>
                  </h1>

                  {/* Subtitle */}
                  <p
                    className="mb-4 fs-4 text-body-emphasis lh-sm"
                  >
                    Analyse any stock yourself just in a few minutes.
                  </p>

                  {/* Search */}
                  <div className="mx-auto mb-3" style={{ maxWidth: "420px" }}>
                    <HeaderSearch placeholder="Search for a company" />
                  </div>

                  {/* Pills */}
                  {popularStocks?.length > 0 && (
                    <div className="d-flex flex-wrap justify-content-center gap-2 pt-1">
                      {popularStocks.map((stock) => (
                        <a
                          key={stock.symbol}
                          href={`/share-price/${stock.symbol.toLowerCase()}`}
                          className="btn btn-sm btn-outline-primary opacity-75"
                        >
                          {stock.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12">
          <HomeAdBanner format="leaderboard" />
        </div>

        <div className="col-12 mt-4">
          <div className="text-center mb-4">
            <h2 className="fs-3 fw-bold mb-0">
              <span className="text-primary opacity-75">Popular</span> Screeners
            </h2>
          </div>

          <div className="row g-3">
            {POPULAR_SCREENERS.map((screener) => {
              return (
                <div key={screener.href} className="col-12 col-md-3 ">
                  <a
                    href={screener.href}
                    className="d-flex align-items-start gap-3 border rounded-3 p-3 text-decoration-none text-body-emphasis h-100 position-relative"
                  >
                    <div
                      className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                      style={{
                        width: 44,
                        height: 44,
                        backgroundColor: screener.bg,
                        color: screener.color,
                      }}
                    >
                      {screener.icon ? (
                        <i className={screener.icon} style={{ fontSize: 18 }} />
                      ) : (
                        <span className="fw-bold" style={{ fontSize: 14 }}>
                          {screener.badge}
                        </span>
                      )}
                    </div>

                    <div className="pe-3">
                      <div className="fw-semibold mb-1">{screener.label}</div>
                      <div
                        className="text-muted"
                        style={{ fontSize: "0.85rem" }}
                      >
                        {screener.description}
                      </div>
                    </div>

                    <i
                      className="fa-solid fa-arrow-up-right-from-square text-primary position-absolute"
                      style={{ top: 12, right: 12, fontSize: 14 }}
                    />
                  </a>
                </div>
              );
            })}
          </div>
        </div>

        <div className="col-12 mt-4">
          <HomeAdBanner format="billboard" />
        </div>
      </div>
    </BootstrapPageShell>
  );
}
