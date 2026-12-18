"use client";

import Link from "next/link";
import { Suspense, use } from "react";
import { BootstrapPageShell } from "./bootstrap-page-shell";
import { Breadcrumbs } from "./breadcrumbs";
import { LoadingMovers, MarketMoverDataTable } from "./market-mover-data-table";
import { MarketMoverContent } from "./market-mover-content";
import { ScreenerSidebar } from "./common/common-sidebar";
import { StickySidebar } from "./common/sticky-sidebar";
import InfoPopover from "./InfoPopover";
import {
  marketScanHref,
  marketScanTabs,
  scanDurations,
} from "../lib/market-scan-pages";

// API times come as ISO ("2026-10-29T15:56:00+05:30") or IST without a zone
// ("2026-10-29 15:32:03")
function formatUpdatedAt(value) {
  const text = String(value || "");
  const date = new Date(
    /([zZ]|[+-]\d\d:\d\d)$/.test(text)
      ? text
      : `${text.replace(" ", "T")}+05:30`,
  );
  if (!value || Number.isNaN(date.getTime())) return "Market data unavailable";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

// Screener page for a Market Today scan, laid out like the other screeners
export function MarketScanClientPage({
  slug,
  config,
  scan,
  content,
  duration,
  initialPage = 1,
  initialPerPage = 25,
}) {
  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Screener", href: "/screener" },
    { label: config.heading, href: `/screener/${slug}` },
  ];
  const durationLabel = scanDurations.find(
    ([value]) => value === duration,
  )?.[1];
  const title = config.withDuration
    ? `${config.title} (${durationLabel})`
    : config.title;

  const filters = config.withDuration ? (
    <div className="btn-group btn-group-sm" role="group" aria-label="Duration">
      {scanDurations.map(([value, label]) => (
        <Link
          className={`btn ${value === duration ? "btn-secondary" : "btn-outline-secondary"}`}
          aria-current={value === duration ? "true" : undefined}
          href={marketScanHref(slug, value)}
          prefetch={false}
          scroll={false}
          key={value}
        >
          {label}
        </Link>
      ))}
    </div>
  ) : null;

  return (
    <main className="market-movers-page">
      <BootstrapPageShell
        header={
          <section
            className="text-white"
            style={{ backgroundColor: "#0B1D33" }}
          >
            <div className="container-fluid px-2 px-xl-4 py-3">
              <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-1 gap-md-2">
                <div style={{ minWidth: 0 }}>
                  <Breadcrumbs
                    breadcrumbs={breadcrumbs}
                    prefetch={false}
                    light
                    className="mb-0"
                  />
                  <div className="d-flex align-items-center gap-2 mt-2">
                    <h1 className="fs-6 fs-md-5 fw-bold lh-sm mb-0 text-white">
                      {title}
                    </h1>
                    <InfoPopover
                      description={config.description}
                      className="text-white"
                    />
                  </div>
                </div>
                <div className="text-md-end flex-shrink-0">
                  <p className="small text-white-50 text-nowrap mb-0">
                    <small>Last updated at </small>{" "}
                    <br className="d-none d-md-inline" />
                    <small>
                      <Suspense fallback="Loading...">
                        <ScanUpdatedAt scan={scan} />
                      </Suspense>
                    </small>
                  </p>
                </div>
              </div>
            </div>
          </section>
        }
      >
        <div className="row g-4 align-items-start seo-layout market-movers-page">
          <div className="col-xl-9">
            <Suspense fallback={<LoadingMovers />}>
              <ScanTable
                scan={scan}
                slug={slug}
                description={config.description}
                exchange="nse"
                currentPage={initialPage}
                perPage={initialPerPage}
                tabs={marketScanTabs(config.group)}
                queryParams={
                  config.withDuration && duration !== scanDurations[0][0]
                    ? { duration }
                    : {}
                }
                locked={config.locked}
                filters={filters}
              />
            </Suspense>
            <MarketMoverContent content={content} />
          </div>

          <StickySidebar as="aside" className="col-12 col-xl-3">
            <ScreenerSidebar />
          </StickySidebar>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

// Both boundaries read the same request, including on duration changes.
function ScanUpdatedAt({ scan }) {
  return formatUpdatedAt(use(scan).updatedAt);
}

function ScanTable({ scan, ...props }) {
  const { rows } = use(scan);
  return <MarketMoverDataTable {...props} data={rows} />;
}
