"use client";

import Link from "next/link";
import { Suspense, use } from "react";
import { BootstrapPageShell } from "./bootstrap-page-shell";
import { Breadcrumbs } from "./breadcrumbs";
import { LoadingMovers, MarketMoverDataTable } from "./market-mover-data-table";
import { ScreenerResultsLayout } from "./screener-results-layout";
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
          className={`btn ${value === duration ? "btn-primary" : "btn-outline-primary"}`}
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
      <BootstrapPageShell>
        <ScreenerResultsLayout content={content}>
          <Breadcrumbs breadcrumbs={breadcrumbs} prefetch={false} />
          <div className="d-flex align-items-center gap-2">
            <h1 className="fs-3 fw-bold lh-sm text-body-emphasis mb-0">
              {title}
            </h1>
            <InfoPopover description={config.description} />
          </div>
          <p className="small text-secondary mb-3 d-inline-flex align-items-center gap-2">
            <small>
              Last Updated: <Suspense fallback="Loading...">
                <ScanUpdatedAt scan={scan} />
              </Suspense>
            </small>
          </p>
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
        </ScreenerResultsLayout>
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
