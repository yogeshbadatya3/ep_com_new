"use client";

import { Fragment, Suspense, use, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { HomeAdBanner } from "../../../components/home-ad-banner";
import InfoPopover from "../../../components/InfoPopover";
import { Pagination } from "../../../components/Pagination";
import { getBreadcrumbs } from "../../../lib/page-data";

const pageBreadcrumbs = getBreadcrumbs("/weekly-outlook");

/* ==========================================================================
   Weekly Outlook
========================================================================== */
export function WeeklyOutlook({
  stocks,
  sectors,
  perPage,
  sectorCode,
  currentPage,
  start,
  end,
  faqs = [],
  description,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isPending, startTransition] = useTransition();
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const [sectorSearch, setSectorSearch] = useState("");
  const [isSectorOpen, setIsSectorOpen] = useState(true);

  const [selectedSectorCode, setSelectedSectorCode] = useState(sectorCode);

  useEffect(() => {
    setSelectedSectorCode(sectorCode);
  }, [sectorCode]);

  function handleFilterChange(filters) {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(filters).forEach(([key, value]) => {
      if (value === null || value === "") params.delete(key);
      else params.set(key, String(value));
    });

    params.set("page", "1");
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  function selectSector(sectorCode) {
    const code = String(sectorCode ?? "").trim();

    if (!code) return;
    if (code === selectedSectorCode) {
      setMobileFiltersOpen(false);
      handleFilterChange({ sectorCode: "" });
      setSelectedSectorCode("");
      return;
    }

    setMobileFiltersOpen(false);
    handleFilterChange({
      sectorCode: code,
    });
    setSelectedSectorCode(code);
  }

  // Only the open mobile drawer needs to track the sticky header.
  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const desktop = window.matchMedia("(min-width: 1200px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileFiltersOpen(false);
    };
    const header = document.querySelector("header");
    const observer = new ResizeObserver(() => setHeaderHeight(header.offsetHeight));
    if (header) observer.observe(header);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [mobileFiltersOpen]);

  /* ==========================================================================
     Close Mobile Filter With Escape
  ========================================================================== */
  useEffect(() => {
    if (!mobileFiltersOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMobileFiltersOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileFiltersOpen]);

  /* ==========================================================================
     Lock Page Scroll While Mobile Filter Is Open
  ========================================================================== */
  useEffect(() => {
    if (!mobileFiltersOpen) {
      return undefined;
    }

    const scrollY = window.scrollY;

    const body = document.body;
    const html = document.documentElement;

    const originalBodyPosition = body.style.position;
    const originalBodyTop = body.style.top;
    const originalBodyWidth = body.style.width;
    const originalBodyOverflow = body.style.overflow;
    const originalBodyPaddingRight = body.style.paddingRight;
    const originalHtmlOverflow = html.style.overflow;

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";

    html.style.overflow = "hidden";

    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      body.style.position = originalBodyPosition;
      body.style.top = originalBodyTop;
      body.style.width = originalBodyWidth;
      body.style.overflow = originalBodyOverflow;
      body.style.paddingRight = originalBodyPaddingRight;

      html.style.overflow = originalHtmlOverflow;

      window.scrollTo(0, scrollY);
    };
  }, [mobileFiltersOpen]);

  /* ==========================================================================
     Filter Content
  ========================================================================== */
  function renderFilterContent() {
    return (
      <div className="border rounded-0">
        {/* ================================================================
            FILTER HEADER
        ================================================================ */}
        <div className="d-flex justify-content-between align-items-center p-3 border-bottom">
          <strong>FILTERS</strong>

          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              className="btn btn-link p-0 text-primary text-decoration-none fw-semibold"
              onClick={() => {
                handleFilterChange({ sectorCode: "" });
                setSelectedSectorCode("");
                setSectorSearch("");
                setMobileFiltersOpen(false);
              }}
            >
              CLEAR
            </button>

            {/* Mobile Close */}
            {mobileFiltersOpen && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center justify-content-center"
                style={{
                  width: "36px",
                  height: "36px",
                }}
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* ================================================================
            SECTORS
        ================================================================ */}
        <div className="accordion accordion-flush">
          <div className="accordion-item border-0">
            <h2 className="accordion-header">
              <button
                type="button"
                className={`accordion-button text-body shadow-none ${
                  !isSectorOpen ? "collapsed" : ""
                }`}
                onClick={() => setIsSectorOpen((current) => !current)}
                aria-expanded={isSectorOpen}
              >
                <strong>Sectors</strong>
              </button>
            </h2>

            {isSectorOpen && (
              <div className="accordion-collapse show">
                <div className="accordion-body p-3">
                  <label htmlFor="weekly-sector-search" className="visually-hidden">
                    Search sectors
                  </label>
                  <input
                    id="weekly-sector-search"
                    name="weekly-sector-search"
                    type="search"
                    value={sectorSearch}
                    onChange={(event) => setSectorSearch(event.target.value)}
                    placeholder="Search sectors"
                    className="form-control form-control-sm mb-2"
                    aria-label="Search sectors"
                  />

                  <div
                    className="overflow-auto thin-scrollbar"
                    style={{
                      maxHeight: "420px",
                      WebkitOverflowScrolling: "touch",
                      overscrollBehavior: "contain",
                    }}
                  >
                    <Suspense fallback={<div style={{ height: 420 }} role="status">Loading sectors…</div>}>
                      <SectorOptions
                        sectors={sectors}
                        search={sectorSearch}
                        selected={selectedSectorCode}
                        onSelect={selectSector}
                        pathname={pathname}
                      />
                    </Suspense>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ==========================================================================
     Mobile Backdrop
  ========================================================================== */
  const mobileBackdropStyle = {
    position: "fixed",
    top: `${headerHeight}px`,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    zIndex: 1050,
    opacity: mobileFiltersOpen ? 1 : 0,
    visibility: mobileFiltersOpen ? "visible" : "hidden",
    transition: "opacity 0.25s ease-in-out, visibility 0.25s ease-in-out",
    touchAction: "none",
  };

  /* ==========================================================================
     Render
  ========================================================================== */
  return (
    <BootstrapPageShell>
      <div className="row gy-4 gx-3 gx-xl-4 align-items-start seo-layout">
        <div className="col-12">
          {/* ================================================================
              BREADCRUMBS
          ================================================================ */}
          <Breadcrumbs breadcrumbs={pageBreadcrumbs} prefetch={false} />

          {/* ================================================================
              TITLE + MOBILE FILTER
          ================================================================ */}
          <div className="d-flex justify-content-between align-items-center gap-3">
            <div className="d-flex align-items-center gap-2">
              <h1 className="fs-3 fw-bold lh-sm mb-0 text-body-emphasis">
                Weekly Outlook
              </h1>
              <InfoPopover description={description} />
            </div>

            <button
              type="button"
              className="btn btn-outline-primary d-xl-none d-inline-flex align-items-center justify-content-center flex-shrink-0"
              onClick={() => {
                setHeaderHeight(document.querySelector("header")?.offsetHeight || 0);
                setMobileFiltersOpen(true);
              }}
              aria-controls="mobileWeeklyOutlookFilters"
              aria-expanded={mobileFiltersOpen}
              aria-label="Open filters"
            >
              <i className="fa-solid fa-sliders" aria-hidden="true" />
            </button>
          </div>

          {/* ================================================================
              CONTENT
          ================================================================ */}
          <div className="mt-3">
            <div className="row g-3">
              <aside
                id="mobileWeeklyOutlookFilters"
                className={`col-xl-3 weekly-sector-panel${mobileFiltersOpen ? " is-open" : ""}`}
                aria-label="Weekly outlook filters"
                style={{ "--weekly-header-height": `${headerHeight}px` }}
              >
                {renderFilterContent()}
              </aside>

              <div className="col-12 col-xl-9">
                <h2 className="fs-5 fw-semibold text-body-emphasis border-bottom pb-3 mb-0">
                  {selectedSectorCode ? (
                    <Suspense fallback="Weekly Outlooks">
                      <SectorHeading sectors={sectors} selected={selectedSectorCode} />
                    </Suspense>
                  ) : "Weekly Outlooks"}
                </h2>
                <Suspense fallback={<LoadingOutlooks />}>
                  <StockList
                    stocks={stocks}
                    sectorCode={sectorCode}
                    currentPage={currentPage}
                    perPage={perPage}
                    start={start}
                    end={end}
                    isPending={isPending}
                  />
                </Suspense>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <HomeAdBanner format="billboard" />
          </div>

          <section
            className="mt-4"
            aria-labelledby="weekly-outlook-faq-heading"
          >
            <h2
              id="weekly-outlook-faq-heading"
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
          <div className="mt-4">
            <HomeAdBanner format="leaderboard" />
          </div>
        </div>
      </div>

      {/* ====================================================================
          MOBILE FILTER BACKDROP
      ==================================================================== */}
      <div
        aria-hidden="true"
        onClick={() => setMobileFiltersOpen(false)}
        className="d-xl-none"
        style={mobileBackdropStyle}
      />
    </BootstrapPageShell>
  );
}

function SectorHeading({ sectors, selected }) {
  const name = use(sectors).find(({ code }) => code === selected)?.name;
  return name ? `${name.replace(/\s+sector$/i, "")} Weekly Outlooks` : "Weekly Outlooks";
}

function SectorOptions({ sectors, search, selected, onSelect, pathname }) {
  const query = search.trim().toLowerCase();
  const matches = use(sectors).filter(({ name }) => name.toLowerCase().includes(query));
  if (!matches.length) {
    return <div className="small text-secondary py-2">No sectors found.</div>;
  }
  return matches.map(({ code, name }) => (
    <div key={code} className="d-flex align-items-center gap-2 py-2 mb-0">
      <input
        id={`weekly-sector-${code}`}
        name="weekly-sector"
        type="checkbox"
        className="form-check-input m-0"
        checked={selected === code}
        onChange={() => onSelect(code)}
        aria-label={name}
      />
      <small className={selected === code ? "text-primary fw-semibold" : "text-body"}>
        <Link
          href={`${pathname}?sectorCode=${encodeURIComponent(code)}&page=1`}
          prefetch={false}
          onClick={(event) => {
            event.preventDefault();
            onSelect(code);
          }}
          aria-current={selected === code ? "page" : undefined}
          className="text-reset text-decoration-none"
        >
          {name}
        </Link>
      </small>
    </div>
  ));
}

function LoadingOutlooks() {
  return (
    <div aria-busy="true" data-route-loading className="weekly-outlook-loading">
      <span role="status" className="visually-hidden">Loading weekly outlooks…</span>
    </div>
  );
}

function StockList({ stocks, sectorCode, currentPage, perPage, start, end, isPending }) {
  const { stockRows, totalRecords, totalPages } = use(stocks);
  // Break between complete three-card rows, leaving at least half the list below the offer.
  const bannerAfter = Math.floor(stockRows.length / 6) * 3;
  const listBanner = (
    <div className="w-100 mt-3">
      <HomeAdBanner format="leaderboard" />
    </div>
  );

  if (!stockRows.length) {
    return (
      <>
        {listBanner}
        <div className="alert alert-warning mt-3 mb-0" role="status">
          Weekly outlook stocks are currently unavailable for this sector.
        </div>
      </>
    );
  }

  return (
    <div className={isPending ? "opacity-50" : ""}>
      <div className="row row-cols-1 row-cols-md-3 gx-3 gx-md-4">
        {bannerAfter === 0 && listBanner}
        {stockRows.map(({ id, symbol, label }, index) => (
          <Fragment key={id}>
            <div className="col">
              <Link
                className="d-block py-3 border-bottom text-body text-decoration-none primary-hover"
                href={`/weekly-outlook/${symbol.toLowerCase()}`}
                prefetch={false}
              >
                <span className="d-block fw-bold text-body-emphasis mb-1">
                  {label}
                </span>
                <span className="d-block small text-body-secondary mb-1">
                  {label} Outlook for the Week
                </span>
                <span className="d-block small text-body-secondary">
                  {start} &ndash; {end}
                </span>
              </Link>
            </div>
            {index + 1 === bannerAfter && listBanner}
          </Fragment>
        ))}
      </div>

      {/* ======================================================
          PAGINATION
      ====================================================== */}
      <div className="mt-3">
        <div className="common-table-footer border-top py-2 px-3">
          <Pagination
            baseUrl="/weekly-outlook"
            queryParams={{ sectorCode }}
            serverPagination={true}
            currentPage={currentPage}
            itemLabel="outlooks"
            pageSizeOptions={[perPage]}
            perPage={perPage}
            totalPages={totalPages}
            totalRecords={totalRecords}
          />
        </div>
      </div>
    </div>
  );
}
