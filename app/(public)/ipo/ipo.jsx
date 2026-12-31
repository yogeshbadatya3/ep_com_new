"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { HomeAdBanner } from "../../../components/home-ad-banner";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { CommonSidebar } from "../../../components/common/common-sidebar";
import { StickySidebar } from "../../../components/common/sticky-sidebar";
import { MarketPredictionCard } from "../../../components/common/market-prediction-card";
import { Suspense } from "react";
import InfoPopover from "../../../components/InfoPopover";
import { getBreadcrumbs } from "../../../lib/page-data";
import DhanIpoActions from "./DhanIpoActions";

const pageBreadcrumbs = getBreadcrumbs("/ipo");
const filters = ["All", "Mainboard", "SME"];
const ipoStages = [
  ["upcoming", "Upcoming", "/ipo/upcoming"],
  ["open", "Open", "/ipo/open"],
  ["closed", "Closed", "/ipo/closed"],
];

function mapRows(rows = []) {
  return rows.map((item) => ({
    id: item.CO_CODE || item.co_code || item.lname,
    companyName: item.lname || item.LNAME || item.Lname || "",
    symbol: item.SYMBOL || item.Symbol || item.symbol || "",
    slug:
      (item.lname || item.LNAME || item.Lname || "")
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/\b(limited|ltd|private|pvt)\b/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .replace(/-+/g, "-") + "-ipo",
    issueType: item.ISSUETYPE || item.IssueType || "Not announced",
    issueSize: item.IssueSize || "Not announced",
    minOfferPrice: item.ISSUEPRICE,
    lotSize: item.MinQty ?? item.MINQTY ?? item.MIN_APPLN ?? item.MULTIPLES,
    openDate: item.OPENDATE || "Not announced",
    closeDate: item.CLOSDATE || "Not announced",
    offerPrice: item.ISSUEPRICE
      ? `₹${item.ISSUEPRICE}${item.ISSUEPRI2 && item.ISSUEPRI2 !== item.ISSUEPRICE ? ` – ₹${item.ISSUEPRI2}` : ""}`
      : "Not announced",
  }));
}

function isSme(ipo) {
  return /sme/i.test(ipo.issueType || "");
}

function filterRows(rows, filter) {
  if (filter === "All") return rows;
  return rows.filter((ipo) => (filter === "SME" ? isSme(ipo) : !isSme(ipo)));
}

function getDateParts(value) {
  if (!value || /not announced/i.test(String(value))) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).formatToParts(date);
  return {
    day: Number(parts.find((part) => part.type === "day")?.value),
    month: parts.find((part) => part.type === "month")?.value,
    year: parts.find((part) => part.type === "year")?.value,
  };
}

function renderOrdinal(day) {
  const lastTwo = day % 100;
  const suffix =
    lastTwo >= 11 && lastTwo <= 13
      ? "th"
      : { 1: "st", 2: "nd", 3: "rd" }[day % 10] || "th";
  return (
    <>
      {day}
      <sup className="ms-0">{suffix}</sup>
    </>
  );
}

function formatCardDateRange(openDate, closeDate) {
  const start = getDateParts(openDate);
  const end = getDateParts(closeDate);
  if (!start && !end) return "Not announced";
  if (!start)
    return (
      <>
        {renderOrdinal(end.day)} {end.month}, {end.year}
      </>
    );
  if (!end)
    return (
      <>
        {renderOrdinal(start.day)} {start.month}, {start.year}
      </>
    );
  if (start.month === end.month && start.year === end.year) {
    return (
      <>
        {renderOrdinal(start.day)} {"\u2013"} {renderOrdinal(end.day)}{" "}
        {end.month}, {end.year}
      </>
    );
  }
  if (start.year === end.year) {
    return (
      <>
        {renderOrdinal(start.day)} {start.month} {"\u2013"}{" "}
        {renderOrdinal(end.day)} {end.month}, {end.year}
      </>
    );
  }
  return (
    <>
      {renderOrdinal(start.day)} {start.month}, {start.year} {"\u2013"}{" "}
      {renderOrdinal(end.day)} {end.month}, {end.year}
    </>
  );
}

function getMinimumAmount(ipo) {
  const amount = Number(ipo.minOfferPrice) * Number(ipo.lotSize);
  return Number.isFinite(amount) && amount > 0
    ? `\u20B9${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount)}`
    : "Not announced";
}

function readNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(String(value).replace(/[₹,%\s,]/g, ""));
  return Number.isFinite(number) ? number : null;
}

function getListingChange(row) {
  const values = Object.fromEntries(
    Object.entries(row || {}).map(([key, value]) => [
      key.toUpperCase().replace(/[^A-Z0-9]/g, ""),
      value,
    ]),
  );
  const findValue = (names) => {
    for (const name of names) {
      const number = readNumber(values[name]);
      if (number !== null) return number;
    }
    return null;
  };
  const reportedChange = findValue([
    "LISTINGGAIN",
    "LISTINGGAINPERCENT",
    "LISTINGGAINPER",
    "LISTINGRETURN",
    "LISTINGCHANGE",
  ]);
  if (reportedChange !== null) return reportedChange;

  const listingPrice = findValue(["LISTINGPRICE", "LISTPRICE", "LISTINGRATE"]);
  const issuePrice = findValue([
    "ISSUEPRICE",
    "ISSUEPRI",
    "ISSUEPRICE2",
    "OFFERPRICE",
  ]);
  return listingPrice !== null && issuePrice !== null
    ? listingPrice - issuePrice
    : null;
}

function IpoSection({ type, rows }) {
  return (
    <section className="" aria-label={`${type} IPO listings`}>
      {rows.length ? (
        <div className="row g-3">
          {rows.slice(0, 5).map((ipo) => {
          const issueDates = formatCardDateRange(ipo.openDate, ipo.closeDate);
          const details = [
            ["Price band", ipo.offerPrice],
            ["Issue size", ipo.issueSize],
            ["Issue dates", issueDates],
            ["Min. amount", getMinimumAmount(ipo)],
          ];

          return (
            <div
              className="col-12 col-md-6 col-xl-4"
              key={ipo.id || ipo.slug || ipo.companyName}
            >
              <article className="h-100 text-body-emphasis border rounded-3">
                <div className="p-3 d-flex flex-column">
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                    <div className="min-w-0 flex-grow-1">
                      <h3
                        className="small fw-bold text-truncate mb-1"
                        title={ipo.companyName}
                        style={{ maxWidth: 180 }}
                      >
                        {ipo.companyName || "IPO"}
                      </h3>
                      <div className="  text-body-secondary text-truncate">
                        {ipo.symbol ? (
                          <>
                            {ipo.symbol} {"\u00B7"}{" "}
                          </>
                        ) : null}
                        {ipo.issueType}
                      </div>
                    </div>
                    {ipo.companyName ? (
                      <Link
                        href={`/ipo/${ipo.slug}`}
                        className="btn btn-sm btn-outline-primary flex-shrink-0"
                        aria-label={`View IPO details for ${ipo.companyName}`}
                      >
                        IPO Details
                      </Link>
                    ) : null}
                  </div>

                  <div className="row g-3 flex-grow-1">
                    {[details.slice(0, 2), details.slice(2)].map(
                      (column, index) => (
                        <div
                          className={`col-6 d-flex flex-column gap-3 ${index === 1 ? "text-end" : ""}`}
                          key={index}
                        >
                          {column.map(([label, value]) => (
                            <div key={label}>
                              <div className="small text-body-secondary">
                                {label}
                              </div>
                              <div
                                className="small fw-semibold text-wrap"
                                title={
                                  typeof value === "string" ? value : undefined
                                }
                              >
                                {value || "Not announced"}
                              </div>
                            </div>
                          ))}
                        </div>
                      ),
                    )}
                  </div>
                </div>
              </article>
            </div>
          );
          })}
        </div>
      ) : (
        <div className="text-center text-body-secondary border rounded-3 p-4">
          No {type} IPOs available
        </div>
      )}
    </section>
  );
}

function IpoStageTabs({ activeStage, onSelect }) {
  return (
    <nav
      className="nav flex-nowrap gap-2"
      role="tablist"
      aria-label="IPO stage"
    >
      {ipoStages.map(([stage, label]) => (
        <button
          key={stage}
          type="button"
          role="tab"
          aria-selected={activeStage === stage}
          aria-controls="ipo-stage-content"
          className={`btn btn-sm rounded-3 px-3 ${activeStage === stage ? "bg-black text-white" : "border-0 text-body-secondary"}`}
          onClick={() => onSelect(stage)}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}

function IpoStageControls({ activeStage, onSelect }) {
  const activeTab = ipoStages.find(([stage]) => stage === activeStage);
  return (
    <div className="d-flex align-items-center justify-content-between gap-2 w-100">
      <IpoStageTabs activeStage={activeStage} onSelect={onSelect} />
      <Link
        href={activeTab?.[2] || "/ipo/open"}
        className="small fw-semibold text-primary text-nowrap text-decoration-none"
      >
        Explore IPOs
      </Link>
    </div>
  );
}

export function Ipo({
  openIpos = [],
  upcomingIpos = [],
  closedIpos = [],
  performanceRows = [],
  marketPredictionsPromise,
  faqs = [],
  description,
}) {
  const [filter, setFilter] = useState("All");
  const [activeStage, setActiveStage] = useState("upcoming");
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const datasets = useMemo(
    () => ({
      open: mapRows(openIpos),
      upcoming: mapRows(upcomingIpos),
      closed: mapRows(closedIpos),
    }),
    [openIpos, upcomingIpos, closedIpos],
  );
  const filteredDatasets = {
    open: filterRows(datasets.open, filter),
    upcoming: filterRows(datasets.upcoming, filter),
    closed: filterRows(datasets.closed, filter),
  };
  const issueTypeByCode = new Map(
    Object.values(datasets)
      .flat()
      .map((ipo) => [String(ipo.id ?? ""), ipo.issueType]),
  );
  const filteredPerformance = filterRows(
    performanceRows.map((row) => ({
      ...row,
      issueType:
        row.ISSUETYPE ||
        row.IssueType ||
        issueTypeByCode.get(String(row.CO_CODE ?? row.co_code ?? "")) ||
        "Not announced",
    })),
    filter,
  );
  const gainsCount = filteredPerformance.filter(
    (row) => (getListingChange(row) ?? 0) > 0,
  ).length;
  const lossesCount = filteredPerformance.filter(
    (row) => (getListingChange(row) ?? 0) < 0,
  ).length;

  return (
    <BootstrapPageShell>
      <div className="row g-4 align-items-start seo-layout">
        <div className="col-12 col-xl-9">
          {/* <Breadcrumbs breadcrumbs={pageBreadcrumbs} /> */}
          <div className="d-flex flex-column flex-md-row justify-content-between gap-2 mb-3 mb-xl-0">
            <div className="min-w-0">
              <Breadcrumbs breadcrumbs={pageBreadcrumbs} />
            </div>
            <div className="flex-shrink-0">
              <DhanIpoActions />
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 mb-3">
            <h1 className="fs-3 fw-bold lh-sm text-body-emphasis mb-0">
              IPO Dashboard
            </h1>
            <InfoPopover description={description} />
          </div>
          <div className="d-flex flex-wrap align-items-center gap-3 mb-2">
            <nav
              className="nav d-inline-flex flex-nowrap gap-4 border-bottom rounded-top flex-grow-1"
              role="tablist"
              aria-label="Filter all IPOs by issue type"
            >
              {filters.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={filter === item}
                  onClick={() => setFilter(item)}
                  className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 px-0 py-2 bg-transparent fs-6 ${filter === item ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold" : "text-body-secondary fw-normal"}`}
                >
                  {item}
                </button>
              ))}
            </nav>
          </div>

          <div className="row g-2 mb-3 flex-nowrap overflow-x-auto overflow-y-hidden hide-scrollbar pb-1">
            {[
              {
                label: "Upcoming IPOs",
                count: filteredDatasets.upcoming.length,
                href: "/ipo/upcoming",
              },
              {
                label: "Open IPOs",
                count: filteredDatasets.open.length,
                href: "/ipo/open",
              },
              {
                label: "Closed IPOs",
                count: filteredDatasets.closed.length,
                href: "/ipo/closed",
              },
              { label: "IPOs listed in gains", count: gainsCount },
              { label: "IPOs listed in losses", count: lossesCount },
            ].map(({ label, count, href }) => {
              const countColor = label.includes("gains")
                ? "text-success"
                : label.includes("losses")
                  ? "text-danger"
                  : "";
              return (
                <div className="col-5 col-md" key={label}>
                  {href ? (
                    <Link
                      href={href}
                      className="d-block h-100 text-decoration-none text-body-emphasis border-0 p-2 bg-secondary bg-opacity-10"
                    >
                      <div className={`fs-4 fw-bold ${countColor}`}>
                        {count}
                      </div>
                      <p className="small mb-0">
                        <small>{label}</small>
                      </p>
                    </Link>
                  ) : (
                    <div className="h-100 border-0 p-2 bg-secondary bg-opacity-10">
                      <div className={`fs-4 fw-bold ${countColor}`}>
                        {count}
                      </div>
                      <p className="small mb-0">
                        <small>{label}</small>
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="sticky-top bg-body d-flex d-md-none flex-column gap-2 shadow-sm py-2">
            <IpoStageControls
              activeStage={activeStage}
              onSelect={setActiveStage}
            />
          </div>
          <div className="d-none d-md-flex mb-3">
            <IpoStageControls
              activeStage={activeStage}
              onSelect={setActiveStage}
            />
          </div>

          <div
            id="ipo-stage-content"
            role="tabpanel"
            aria-label={`${activeStage} IPOs`}
          >
            <IpoSection
              type={activeStage}
              rows={filteredDatasets[activeStage]}
            />
          </div>
          <div className="mt-4">
            <HomeAdBanner format="leaderboard" />
          </div>
          <section className="mt-4" aria-labelledby="ipo-faq-heading">
            <h2
              id="ipo-faq-heading"
              className="fs-4 fw-bold mb-3 text-body-emphasis"
            >
              Frequently Asked Questions
            </h2>
            <div className="accordion accordion-flush">
              {faqs.map(({ question, answer }, index) => (
                <div className="accordion-item" key={question}>
                  <h3 className="accordion-header">
                    <button
                      type="button"
                      className={`accordion-button text-body-emphasis shadow-none ${
                        openFaqIndex !== index ? "collapsed" : ""
                      }`}
                      onClick={() =>
                        setOpenFaqIndex((currentIndex) =>
                          currentIndex === index ? -1 : index,
                        )
                      }
                      aria-expanded={openFaqIndex === index}
                    >
                      {question}
                    </button>
                  </h3>
                  {openFaqIndex === index ? (
                    <div className="accordion-collapse show">
                      <p className="accordion-body mb-0 text-body-secondary">
                        {answer}
                      </p>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        </div>
        <StickySidebar as="aside" className="col-12 col-xl-3">
          <div className="mb-3">
            <HomeAdBanner format="rectangle" />
          </div>
          <div className="mb-3">
            <Suspense fallback={<MarketPredictionCardFallback />}>
              <MarketPredictionCard
                predictionPromise={marketPredictionsPromise}
              />
            </Suspense>
          </div>
          <CommonSidebar
            ariaLabel="IPO related market links"
            excludeGroups={[
              "Index Composition",
              "News",
              "Download Historical Data",
              "Screener",
            ]}
            titleOverrides={{ "Market Today": "Investor Tools" }}
            showPortfolioPromo
          />
        </StickySidebar>
      </div>
      <div className="mt-4">
        <HomeAdBanner format="leaderboard" placement="footer" />
      </div>
    </BootstrapPageShell>
  );
}

function MarketPredictionCardFallback() {
  return (
    <section
      className="overflow-hidden rounded-3 border bg-body"
      aria-label="Market prediction"
    >
      <header
        className="px-3 py-3 text-white"
        style={{ backgroundColor: "#102344" }}
      >
        <h2 className="h6 fw-bold mb-0">Market prediction</h2>
      </header>
      <p className="small text-secondary p-3 mb-0">Loading predictions…</p>
    </section>
  );
}
