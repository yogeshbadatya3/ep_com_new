"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import InfoPopover from "../../../components/InfoPopover";
import { Pagination } from "../../../components/Pagination";
import { getBreadcrumbs } from "../../../lib/page-data";

const pageBreadcrumbs = getBreadcrumbs("/weekly-outlook");

/* ==========================================================================
   Weekly Outlook
========================================================================== */
export function WeeklyOutlook({
  initialRows = [],
  initialSectors = [],
  paginationMeta,
  perPage = 15,
  initialFilters = {},
  currentPage = 1,
  start,
  end,
  faqs = [],
  description,
}) {
  const totalRecords =
    Number(paginationMeta?.totalRecords ?? paginationMeta?.total ?? 0) || 0;
  const totalPages =
    Number(
      paginationMeta?.totalPages ??
        paginationMeta?.pages ??
        Math.ceil(totalRecords / perPage),
    ) || 1;

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isPending, startTransition] = useTransition();
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const [sectorSearch, setSectorSearch] = useState("");
  const [isSectorOpen, setIsSectorOpen] = useState(true);

  /* ==========================================================================
     Initial filters (same approach as share-price)
  ========================================================================== */
  const [selectedSectorCode, setSelectedSectorCode] = useState(
    String(initialFilters?.sectorCode ?? "").trim(),
  );

  /* ==========================================================================
     Keep local state synchronized with server URL state
  ========================================================================== */
  useEffect(() => {
    setSelectedSectorCode(
      String(initialFilters?.sectorCode ?? "").trim(),
    );
  }, [initialFilters?.sectorCode]);

  /* ==========================================================================
     Sectors
  ========================================================================== */
  const uniqueSectors = useMemo(() => {
    const seenCodes = new Set();

    return initialSectors
      .filter((sector) => {
        const code = String(sector?.code ?? "").trim();
        if (!code || seenCodes.has(code)) return false;
        seenCodes.add(code);
        return true;
      })
      .sort((a, b) =>
        String(a?.name ?? "").localeCompare(String(b?.name ?? "")),
      );
  }, [initialSectors]);

  const filteredSectors = useMemo(() => {
    const query = sectorSearch.trim().toLowerCase();

    if (!query) {
      return uniqueSectors;
    }

    return uniqueSectors.filter((sector) =>
      String(sector?.name ?? "")
        .toLowerCase()
        .includes(query),
    );
  }, [uniqueSectors, sectorSearch]);

  const selectedSectorName = uniqueSectors.find(
    (sector) => sector.code === selectedSectorCode,
  )?.name;

  /* ==========================================================================
     Filter handlers
  ========================================================================== */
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

  /* ==========================================================================
     Detect Header Height
  ========================================================================== */
  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const header = document.querySelector("header");

    if (!header) {
      setHeaderHeight(0);
      return undefined;
    }

    const updateHeaderHeight = () => {
      const height = header.getBoundingClientRect().height;

      setHeaderHeight(Math.ceil(height));
    };

    updateHeaderHeight();

    const resizeObserver = new ResizeObserver(() => {
      updateHeaderHeight();
    });

    resizeObserver.observe(header);

    window.addEventListener("resize", updateHeaderHeight);
    window.addEventListener("orientationchange", updateHeaderHeight);

    return () => {
      resizeObserver.disconnect();

      window.removeEventListener("resize", updateHeaderHeight);
      window.removeEventListener("orientationchange", updateHeaderHeight);
    };
  }, []);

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
  function renderFilterContent({ mobile = false } = {}) {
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
                if (mobile) setMobileFiltersOpen(false);
              }}
            >
              CLEAR
            </button>

            {/* Mobile Close */}
            {mobile && (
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
                  <label
                    htmlFor={
                      mobile
                        ? "mobile-weekly-sector-search"
                        : "weekly-sector-search"
                    }
                    className="visually-hidden"
                  >
                    Search sectors
                  </label>

                  <input
                    id={
                      mobile
                        ? "mobile-weekly-sector-search"
                        : "weekly-sector-search"
                    }
                    name={
                      mobile
                        ? "mobile-weekly-sector-search"
                        : "weekly-sector-search"
                    }
                    type="search"
                    value={sectorSearch}
                    onChange={(event) => setSectorSearch(event.target.value)}
                    placeholder="Search sectors"
                    className="form-control form-control-sm mb-2"
                    aria-label="Search sectors"
                  />

                  <div
                    className="overflow-auto"
                    style={{
                      maxHeight: "420px",
                      WebkitOverflowScrolling: "touch",
                      overscrollBehavior: "contain",
                    }}
                  >
                    {filteredSectors.length === 0 ? (
                      <div className="small text-secondary py-2">
                        No sectors found.
                      </div>
                    ) : (
                      filteredSectors.map((sector) => {
                        const code = String(sector?.code ?? "").trim();

                        if (!code) {
                          return null;
                        }

                        const isSelected = selectedSectorCode === code;

                        const checkboxId = `${
                          mobile ? "mobile" : "desktop"
                        }-weekly-sector-${code}`;

                        return (
                          <div
                            key={code}
                            className="d-flex align-items-center gap-2 py-2 mb-0"
                            style={{
                              cursor: "pointer",
                            }}
                          >
                            <input
                              id={checkboxId}
                              name={
                                mobile
                                  ? "mobile-weekly-sector"
                                  : "desktop-weekly-sector"
                              }
                              type="checkbox"
                              className="form-check-input m-0"
                              checked={isSelected}
                              onChange={() => selectSector(code)}
                            />

                            <small
                              className={
                                isSelected
                                  ? "text-primary fw-semibold"
                                  : "text-body"
                              }
                            >
                              <Link
                                href={`${pathname}?sectorCode=${encodeURIComponent(code)}&page=1`}
                                prefetch={false}
                                onClick={(event) => {
                                  event.preventDefault();
                                  selectSector(code);
                                }}
                                aria-current={isSelected ? "page" : undefined}
                                className="text-reset text-decoration-none"
                              >
                                {sector?.name || "-"}
                              </Link>
                            </small>
                          </div>
                        );
                      })
                    )}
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
     Mobile Drawer
  ========================================================================== */
  const mobileDrawerStyle = {
    position: "fixed",
    top: `${headerHeight}px`,
    right: 0,
    bottom: 0,
    width: "min(380px, 92vw)",
    maxWidth: "100vw",
    backgroundColor: "var(--bs-body-bg)",
    zIndex: 1055,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    transform: mobileFiltersOpen ? "translateX(0)" : "translateX(100%)",
    transition: "transform 0.25s ease-in-out",
    boxShadow: mobileFiltersOpen ? "-8px 0 30px rgba(0, 0, 0, 0.12)" : "none",
    visibility: mobileFiltersOpen ? "visible" : "hidden",
    overscrollBehavior: "contain",
  };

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
      <div className="row g-4 align-items-start seo-layout">
        <div className="col-12">
          {/* ================================================================
              BREADCRUMBS
          ================================================================ */}
          <Breadcrumbs breadcrumbs={pageBreadcrumbs} />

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

            <Link
              href="#mobileWeeklyOutlookFilters"
              className="btn btn-outline-primary d-xl-none d-inline-flex align-items-center justify-content-center flex-shrink-0"
              onClick={(event) => {
                event.preventDefault();
                setMobileFiltersOpen(true);
              }}
              aria-controls="mobileWeeklyOutlookFilters"
              aria-expanded={mobileFiltersOpen}
              aria-label="Open filters"
            >
              <i className="fa-solid fa-sliders" aria-hidden="true" />
            </Link>
          </div>

          {/* ================================================================
              CONTENT
          ================================================================ */}
          <div className="mt-3">
            <div className="row g-3">
              {/* ============================================================
                  DESKTOP FILTER
              ============================================================ */}
              <div className="col-12 col-xl-3 d-none d-xl-block">
                {renderFilterContent()}
              </div>

              {/* ============================================================
                  WEEKLY OUTLOOK CONTENT
              ============================================================ */}
              <div className="col-12 col-xl-9">
                <h2 className="fs-5 fw-semibold text-body-emphasis border-bottom pb-3 mb-0">
                  {selectedSectorName
                    ? `${selectedSectorName.replace(/\s+sector$/i, "")} Weekly Outlooks`
                    : "Weekly Outlooks"}
                </h2>

                {/* ========================================================
                    OUTLOOK LIST
                ======================================================== */}
                {initialRows.length > 0 ? (
                  <div className={isPending ? "opacity-50" : ""}>
                    <div className="row row-cols-1 row-cols-md-3 gx-4">
                      {initialRows.map(({ id, symbol, label }) => (
                        <div className="col" key={id}>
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
                      ))}
                    </div>

                    {/* ======================================================
                        PAGINATION
                    ====================================================== */}
                    <div className="mt-3">
                      <div className="common-table-footer border-top py-2 px-3">
                        <Pagination
                          baseUrl="/weekly-outlook"
                          queryParams={{
                            sectorCode: initialFilters?.sectorCode,
                          }}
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
                ) : (
                  <div className="alert alert-warning mt-3 mb-0" role="status">
                    Weekly outlook stocks are currently unavailable for this
                    sector.
                  </div>
                )}
              </div>
            </div>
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

      {/* ====================================================================
          MOBILE FILTER DRAWER
      ==================================================================== */}
      <aside
        id="mobileWeeklyOutlookFilters"
        aria-label="Mobile weekly outlook filters"
        aria-hidden={!mobileFiltersOpen}
        className="d-xl-none"
        style={mobileDrawerStyle}
      >
        <div
          className="flex-grow-1 overflow-auto"
          style={{
            minHeight: 0,
            WebkitOverflowScrolling: "touch",
            overscrollBehavior: "contain",
          }}
        >
          {renderFilterContent({ mobile: true })}
        </div>
      </aside>
    </BootstrapPageShell>
  );
}
