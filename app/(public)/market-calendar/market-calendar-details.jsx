"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { CommonTable } from "../../../components/CommonTable";
import InfoPopover from "../../../components/InfoPopover";
import { getBreadcrumbs } from "../../../lib/page-data";

function normalizeEvent(row) {
  const company =
    row?.companyName ??
    row?.company ??
    row?.coName ??
    row?.co_name ??
    row?.company_name ??
    row?.companyname ??
    row?.lname ??
    row?.LNAME ??
    row?.COMPNAME ??
    row?.S_NAME ??
    row?.symbol ??
    row?.Symbol ??
    row?.SYMBOL ??
    row?.scripName ??
    row?.clientName ??
    row?.traderName ??
    "Company";
  const event =
    row?.eventName ??
    row?.actionType ??
    row?.corpact_desc ??
    row?.corpactDesc ??
    row?.CORP_ACTION_SHORT ??
    row?.announcementType ??
    row?.categoryName ??
    row?.subCategoryName ??
    row?.type ??
    row?.dealType ??
    row?.transactionType ??
    row?._calendarCategory ??
    "Market event";
  const details =
    row?.details ??
    row?.description ??
    row?.purpose ??
    row?.remarks ??
    row?.subject ??
    row?.caption ??
    row?.period ??
    row?.quarter ??
    row?.resultPeriod ??
    row?.value ??
    "-";
  const logo =
    row?.companyLogo ??
    row?.company_logo ??
    row?.logoUrl ??
    row?.logoURL ??
    row?.logo ??
    row?.imageUrl ??
    row?.companyImage ??
    "";
  const symbol =
    row?.symbol ??
    row?.Symbol ??
    row?.SYMBOL ??
    row?.nseSymbol ??
    row?.NSESymbol ??
    row?.ticker ??
    row?.Ticker ??
    "";
  const rawDate =
    row?.eventDate ??
    row?.EventDate ??
    row?.event_date ??
    row?.announcementDate ??
    row?.AnnouncementDate ??
    row?.announcement_date ??
    row?.sourceDate ??
    row?.SourceDate ??
    row?.effectiveFromDate ??
    row?.EF_FROMDATE ??
    row?.SDATE ??
    row?.exDate ??
    row?.ExDate ??
    row?.EXDATE ??
    row?.ex_date ??
    row?.EX_DATE ??
    row?.xDate ??
    row?.XDATE ??
    row?.date ??
    row?.Date ??
    row?.newsdate ??
    row?.NewsDate ??
    row?.NEWSDATE ??
    row?.tradeDate ??
    row?.trade_date ??
    row?.recordDate ??
    row?.RecordDate ??
    row?.RECORDDATE ??
    row?.RECRD_DATE ??
    row?.meetingDate ??
    row?.MeetingDate ??
    row?.MEETINGDATE;
  const date = normalizeCalendarDate(rawDate);
  return {
    // CommonTable keys rows by id; ids are only unique within a source.
    id: row?.id ? `${row._calendarCategory}:${row.id}` : undefined,
    date,
    company: String(company),
    // Announcement types come as "General_Announcements".
    event: String(event).replace(/_/g, " "),
    details: String(details).trim() || "-",
    logo: String(logo),
    symbol: String(symbol).trim(),
    category: row?._calendarCategory ?? "Announcements",
  };
}

// Rows and the API's type list spell names differently
// ("General_Announcements" vs "General Announcements", "bulk" vs "Bulk").
function eventFilterKey(category, subType) {
  return `${category}:${subType}`
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// Event types from the API, in its order, with this range's counts. Types
// with no events in the range are left out. A source without sub types is
// listed as one entry.
function toEventFilters(categories) {
  return categories
    .map((category) => {
      const subTypes = category.subCategories?.length
        ? category.subCategories
        : [category];
      return {
        name: category.name,
        totalRecords: category.totalRecords,
        subEvents: subTypes
          .filter((sub) => sub.totalRecords > 0)
          .map((sub) => ({
            key: eventFilterKey(category.name, sub.name),
            // What the server needs to ask the API for this sub type.
            filter: {
              category: category.name,
              id: sub.id ?? null,
              name: sub.name,
            },
            name: sub.name,
            totalRecords: sub.totalRecords,
          })),
      };
    })
    .filter((category) => category.subEvents.length);
}

const TWO_LINE_CLAMP = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
};

// Long details show two lines, with "Show more" only when the text is
// actually cut off (checked again when the column width changes).
function ClampedText({ text }) {
  const textRef = useRef(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isClamped, setIsClamped] = useState(false);

  useEffect(() => {
    const element = textRef.current;
    if (!element || isExpanded) return undefined;

    const measure = () =>
      setIsClamped(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, isExpanded]);

  return (
    <>
      <span ref={textRef} style={isExpanded ? undefined : TWO_LINE_CLAMP}>
        {text}
      </span>
      {(isClamped || isExpanded) && (
        <button
          type="button"
          className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none"
          onClick={() => setIsExpanded((value) => !value)}
          aria-expanded={isExpanded}
        >
          {isExpanded ? "Show less" : "Show more"}
        </button>
      )}
    </>
  );
}

function stockSlug(item) {
  return (item.symbol || item.company)
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeCalendarDate(value) {
  if (!value) return "";
  const text = String(value).trim();
  const isoDate = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const localDate = text.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})/);
  let year;
  let month;
  let day;
  if (isoDate) {
    [, year, month, day] = isoDate;
  } else if (localDate) {
    [, day, month, year] = localDate;
  } else {
    const parsed = new Date(text);
    if (Number.isNaN(parsed.getTime())) return "";
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(parsed);
  }
  const normalized = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const check = new Date(`${normalized}T00:00:00.000Z`);
  return !Number.isNaN(check.getTime()) &&
    check.toISOString().slice(0, 10) === normalized
    ? normalized
    : "";
}

function getEventBadgeClass(event) {
  const name = String(event).toLowerCase();
  if (name.includes("dividend"))
    return "text-success-emphasis bg-success-subtle";
  if (
    name.includes("agm") ||
    name.includes("egm") ||
    name.includes("meeting")
  ) {
    return "text-primary-emphasis bg-primary-subtle";
  }
  if (
    name.includes("bonus") ||
    name.includes("split") ||
    name.includes("rights")
  ) {
    return "text-info-emphasis bg-info-subtle";
  }
  if (name.includes("result")) return "text-warning-emphasis bg-warning-subtle";
  return "text-secondary-emphasis bg-secondary-subtle";
}

function dateLabel(value) {
  const date = new Date(`${value}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    weekday: "short",
    timeZone: "UTC",
  }).format(date);
}

function getTodayInIndia() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export default function MarketCalendarDetails({
  initialDate,
  pageSizeOptions,
  eventCategoryNames,
  getMarketCalendarFiltersAction,
  getMarketCalendarEventsAction,
  description,
}) {
  const today = initialDate || getTodayInIndia();
  const breadcrumbs = getBreadcrumbs("/market-calendar");
  const [rangeStart, setRangeStart] = useState(
    () => new Date(`${today}T00:00:00.000Z`),
  );
  // Checked sub types as { key, filter }, kept apart from the sidebar list
  // so a selection survives while that list reloads.
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [companySearch, setCompanySearch] = useState("");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const rangeEnd = new Date(rangeStart);
  rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 15);
  const rangeFormatter = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const rangeText = `${rangeFormatter.format(rangeStart)} - ${rangeFormatter.format(rangeEnd)}`;
  const rangeStartKey = rangeStart.toISOString().slice(0, 10);
  const rangeEndKey = rangeEnd.toISOString().slice(0, 10);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(pageSizeOptions[0]);
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({ totalRecords: 0, totalPages: 1 });
  // Sidebar counts by source name, and the sources still loading.
  const [categoriesByName, setCategoriesByName] = useState({});
  const [loadingCategoryNames, setLoadingCategoryNames] =
    useState(eventCategoryNames);
  // The range whose table has loaded; the sidebar waits for it.
  const [loadedRangeKey, setLoadedRangeKey] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const tableRef = useRef(null);
  const rangeKey = `${rangeStartKey}:${rangeEndKey}`;

  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return undefined;
    const updateHeaderHeight = () =>
      setHeaderHeight(Math.ceil(header.getBoundingClientRect().height));
    updateHeaderHeight();
    const observer = new ResizeObserver(updateHeaderHeight);
    observer.observe(header);
    window.addEventListener("resize", updateHeaderHeight);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateHeaderHeight);
    };
  }, []);

  useEffect(() => {
    if (!showMobileFilters) return undefined;
    const scrollY = window.scrollY;
    const body = document.body;
    const html = document.documentElement;
    const oldPosition = body.style.position;
    const oldTop = body.style.top;
    const oldWidth = body.style.width;
    const oldOverflow = body.style.overflow;
    const oldPaddingRight = body.style.paddingRight;
    const oldHtmlOverflow = html.style.overflow;
    const scrollbarWidth = window.innerWidth - html.clientWidth;
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      body.style.position = oldPosition;
      body.style.top = oldTop;
      body.style.width = oldWidth;
      body.style.overflow = oldOverflow;
      body.style.paddingRight = oldPaddingRight;
      html.style.overflow = oldHtmlOverflow;
      window.scrollTo(0, scrollY);
    };
  }, [showMobileFilters]);

  useEffect(() => {
    if (!showMobileFilters) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setShowMobileFilters(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [showMobileFilters]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1200px)");
    const closeOnDesktop = () => {
      if (desktopQuery.matches) setShowMobileFilters(false);
    };
    closeOnDesktop();
    desktopQuery.addEventListener("change", closeOnDesktop);
    return () => desktopQuery.removeEventListener("change", closeOnDesktop);
  }, []);

  // Sidebar counts change only with the date range. The API handles
  // requests that arrive together as one slow batch, so the counts start
  // after the table has loaded, and the 34 slow Announcements counts start
  // after the other types' counts, which then show within about a second.
  useEffect(() => {
    if (loadedRangeKey !== rangeKey) return undefined;

    let active = true;
    const slowNames = eventCategoryNames.filter(
      (name) => name === "Announcements",
    );
    const quickNames = eventCategoryNames.filter(
      (name) => !slowNames.includes(name),
    );
    setCategoriesByName({});
    setLoadingCategoryNames(eventCategoryNames);

    async function loadCounts() {
      for (const categoryNames of [quickNames, slowNames]) {
        const result = await getMarketCalendarFiltersAction({
          dateFrom: rangeStartKey,
          dateTo: rangeEndKey,
          categoryNames,
        }).catch(() => []);
        if (!active) return;
        setCategoriesByName((current) => ({
          ...current,
          ...Object.fromEntries(
            (Array.isArray(result) ? result : []).map((category) => [
              category.name,
              category,
            ]),
          ),
        }));
        setLoadingCategoryNames((current) =>
          current.filter((name) => !categoryNames.includes(name)),
        );
      }
    }
    loadCounts();
    return () => {
      active = false;
    };
  }, [loadedRangeKey, rangeKey, getMarketCalendarFiltersAction]);

  const isLoadingFilters = loadingCategoryNames.length > 0;
  const eventFilters = useMemo(
    () =>
      toEventFilters(
        eventCategoryNames
          .map((name) => categoriesByName[name])
          .filter(Boolean),
      ),
    [categoriesByName, eventCategoryNames],
  );
  const selectedKeys = selectedTypes.map((item) => item.key);
  // A string, so the effect below only refetches when the selection changes.
  const selectedFiltersKey = JSON.stringify(
    selectedTypes.map((item) => item.filter),
  );

  // Once every count is in, drop selections with no events in the new
  // range, so a hidden checkbox can't keep the list empty.
  useEffect(() => {
    if (isLoadingFilters) return;
    const available = new Set(
      eventFilters.flatMap((group) => group.subEvents.map((item) => item.key)),
    );
    const next = selectedTypes.filter((item) => available.has(item.key));
    if (next.length !== selectedTypes.length) {
      setSelectedTypes(next);
      setPage(1);
    }
  }, [eventFilters, isLoadingFilters]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(false);
    getMarketCalendarEventsAction({
      dateFrom: rangeStartKey,
      dateTo: rangeEndKey,
      filters: JSON.parse(selectedFiltersKey),
      page,
      perPage,
    })
      .then((result) => {
        if (active) {
          setEvents(
            (result?.data ?? [])
              .map(normalizeEvent)
              .filter((item) => item.date),
          );
          setMeta({
            totalRecords: Number(result?.meta?.totalRecords) || 0,
            totalPages: Number(result?.meta?.totalPages) || 1,
          });
          setLoadError(Boolean(result?.error));
          setIsLoading(false);
          setLoadedRangeKey(`${rangeStartKey}:${rangeEndKey}`);
        }
      })
      .catch(() => {
        if (active) {
          setEvents([]);
          setMeta({ totalRecords: 0, totalPages: 1 });
          setLoadError(true);
          setIsLoading(false);
          setLoadedRangeKey(`${rangeStartKey}:${rangeEndKey}`);
        }
      });
    return () => {
      active = false;
    };
  }, [
    rangeStartKey,
    rangeEndKey,
    selectedFiltersKey,
    page,
    perPage,
    getMarketCalendarEventsAction,
  ]);

  function changeRange(days) {
    setRangeStart((value) => new Date(value.getTime() + days * 86400000));
    setPage(1);
    // The old range's counts would be wrong while the new ones load.
    setCategoriesByName({});
    setLoadingCategoryNames(eventCategoryNames);
  }

  function toggleType(type) {
    setSelectedTypes((current) =>
      current.some((item) => item.key === type.key)
        ? current.filter((item) => item.key !== type.key)
        : [...current, { key: type.key, filter: type.filter }],
    );
    setPage(1);
  }

  function goToPage(nextPage) {
    setPage(nextPage);
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function changePageSize(nextPerPage) {
    setPerPage(nextPerPage);
    goToPage(1);
  }

  // The API cannot search by company name, so the search box filters the
  // rows of the current page. Sorted by date so each date is one group
  // (sources come back in different date orders).
  const visibleEvents = useMemo(
    () =>
      events
        .filter((item) =>
          item.company
            .toLowerCase()
            .includes(companySearch.trim().toLowerCase()),
        )
        .sort((a, b) => a.date.localeCompare(b.date)),
    [events, companySearch],
  );
  // A heading row per date, as the calendar showed before.
  function getDateGroup(item) {
    return {
      key: item.date,
      label: (
        <span className="d-flex align-items-center text-primary gap-2">
          <strong>{dateLabel(item.date)}</strong>
          {item.date === today && (
            <span className="fw-semibold text-body-emphasis">Today</span>
          )}
        </span>
      ),
    };
  }

  const emptyTitle = isLoading
    ? "Loading market events…"
    : loadError
      ? `Market events could not be loaded for ${rangeText}. Please try again later.`
      : "No events for selected dates and filters";
  const emptyMessage =
    isLoading || loadError
      ? undefined
      : "Try removing filters or changing date range";
  const hasActiveFilters =
    selectedTypes.length > 0 || Boolean(companySearch.trim());

  const columns = [
    {
      key: "company",
      title: "Company",
      cellTag: "th",
      // Fixed shares keep long details from squeezing the other columns.
      style: { width: "35%", minWidth: 200 },
      render: (item) => (
        <div
          className="d-flex align-items-center gap-2"
          style={{ minWidth: 0 }}
        >
          {item.logo && (
            <img
              src={item.logo}
              alt={`${item.company} logo`}
              width="24"
              height="24"
              className="border rounded p-1 flex-shrink-0"
              style={{ objectFit: "contain" }}
            />
          )}
          <Link
            href={`/share-price/${stockSlug(item)}`}
            className="text-decoration-none text-body-emphasis text-truncate fw-normal text-break"
            style={{ maxWidth: "120px" }}
          >
            {item.company}
          </Link>
        </div>
      ),
    },
    {
      key: "event",
      title: "Event",
      style: { width: "22%", minWidth: 170 },
      render: (item) => (
        <span
          className={`badge d-inline-block fw-normal text-nowrap ${getEventBadgeClass(item.event)}`}
        >
          {item.event}
        </span>
      ),
    },
    {
      key: "details",
      title: "Details",
      // Wrap long descriptions in the mobile view instead of cutting them off
      mobileWrap: true,
      style: { width: "43%", minWidth: 260 },
      cellClassName: "p-3 fw-normal text-body-secondary",
      render: (item) =>
        item.details && item.details !== "-" ? (
          <ClampedText text={item.details} />
        ) : (
          "-"
        ),
    },
  ];

  return (
    <main className="share-price-page market-calendar-page">
      <BootstrapPageShell>
        <div className="row g-4 align-items-start seo-layout">
          <div className="col-12">
            <div className="mb-3">
              <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
              <div className="d-flex align-items-center gap-2">
                <h1 className="fs-3 fw-bold lh-sm mb-0 text-body-emphasis">
                  Market Events
                </h1>
                <InfoPopover description={description} />
              </div>
              <button
                type="button"
                className="btn btn-outline-primary d-xl-none d-inline-flex align-items-center justify-content-center flex-shrink-0"
                onClick={() => setShowMobileFilters(true)}
                aria-controls="marketCalendarMobileFilters"
                aria-expanded={showMobileFilters}
                aria-label="Open filters"
              >
                <i className="fa-solid fa-sliders" aria-hidden="true" />
              </button>
            </div>
            <div className="row g-3">
              {showMobileFilters && (
                <button
                  type="button"
                  className="offcanvas-backdrop show d-xl-none border-0 p-0"
                  onClick={() => setShowMobileFilters(false)}
                  aria-label="Close filters"
                  style={{
                    top: headerHeight,
                    right: 0,
                    bottom: 0,
                    left: 0,
                    width: "auto",
                    height: "auto",
                  }}
                />
              )}
              <aside
                id="marketCalendarMobileFilters"
                aria-label="Market calendar filters"
                aria-hidden={showMobileFilters ? undefined : true}
                className={
                  showMobileFilters
                    ? "offcanvas offcanvas-end show d-xl-none"
                    : "col-12 col-xl-3 d-none d-xl-block"
                }
                style={
                  showMobileFilters
                    ? {
                        "--bs-offcanvas-width": "min(380px, 92vw)",
                        top: headerHeight,
                        bottom: 0,
                      }
                    : undefined
                }
              >
                <div
                  className={
                    showMobileFilters
                      ? "offcanvas-body p-0 border rounded-0"
                      : "border rounded-0"
                  }
                >
                  <div className="d-flex align-items-center justify-content-between px-3 py-3 py-md-2 border-bottom">
                    <strong className="flex-shrink-0">FILTERS</strong>
                    <div className="d-flex align-items-center gap-2">
                      <button
                        className="btn btn-link p-0 small fw-semibold text-primary text-decoration-none text-nowrap flex-shrink-0"
                        onClick={() => {
                          setSelectedTypes([]);
                          setCompanySearch("");
                          setPage(1);
                        }}
                        disabled={!selectedTypes.length && !companySearch}
                      >
                        <small> CLEAR ALL </small>
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm d-inline-flex d-xl-none align-items-center justify-content-center flex-shrink-0 p-0"
                        style={{ width: 32, height: 32 }}
                        onClick={() => setShowMobileFilters(false)}
                        aria-label="Close filters"
                      >
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div className="p-3 border-bottom">
                    <label className="d-flex align-items-center gap-2 border rounded p-2 mb-3">
                      <i
                        className="fa-solid fa-magnifying-glass text-secondary"
                        aria-hidden="true"
                      />
                      <input
                        className="form-control form-control-sm border-0 shadow-none p-0"
                        placeholder="Search a stock..."
                        value={companySearch}
                        onChange={(event) =>
                          setCompanySearch(event.target.value)
                        }
                        aria-label="Search a stock on this page"
                      />
                    </label>
                    <div
                      className="d-flex align-items-center justify-content-between gap-2 border rounded px-3 py-2"
                      aria-label="Date range"
                    >
                      <i
                        className="fa-regular fa-calendar text-secondary"
                        aria-hidden="true"
                      />
                      <strong className="small text-nowrap flex-grow-1">
                        {rangeText}
                      </strong>
                      <button
                        className="btn btn-link p-0 text-secondary"
                        onClick={() => changeRange(-16)}
                        aria-label="Previous date range"
                      >
                        <i className="fa-solid fa-chevron-left" />
                      </button>
                      <button
                        className="btn btn-link p-0 text-secondary"
                        onClick={() => changeRange(16)}
                        aria-label="Next date range"
                      >
                        <i className="fa-solid fa-chevron-right" />
                      </button>
                    </div>
                  </div>
                  <div className="px-3 py-2 border-bottom fw-semibold">
                    Type of event
                  </div>
                  {eventFilters.length ? (
                    <fieldset className="border-0 m-0 p-3">
                      <legend className="visually-hidden">Type of event</legend>
                      {eventFilters
                        .flatMap((group) => group.subEvents)
                        .map((type) => (
                          <label
                            key={type.key}
                            className="d-flex align-items-start gap-2 py-1 mb-0 small"
                            style={{ cursor: "pointer" }}
                          >
                            <input
                              className="form-check-input m-0 mt-1 flex-shrink-0"
                              type="checkbox"
                              checked={selectedKeys.includes(type.key)}
                              onChange={() => toggleType(type)}
                            />
                            <span className="flex-grow-1">
                              <small>{type.name}</small>
                            </span>
                            <span className="text-secondary text-nowrap">
                              <small>
                                {type.totalRecords}{" "}
                                {type.totalRecords === 1 ? "event" : "events"}
                              </small>
                            </span>
                          </label>
                        ))}
                    </fieldset>
                  ) : isLoadingFilters ? null : (
                    <div className="p-3 small text-secondary">
                      No events in {rangeText}.
                    </div>
                  )}
                  {isLoadingFilters && (
                    <div
                      className={`px-3 pb-3 small text-secondary${eventFilters.length ? "" : " pt-3"}`}
                      role="status"
                    >
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        aria-hidden="true"
                      />
                      {eventFilters.length
                        ? `Loading ${loadingCategoryNames.join(", ")} types…`
                        : "Loading event types…"}
                    </div>
                  )}
                </div>
              </aside>
              <div className="col-12 col-xl-9">
                <div className="mb-3">
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <div className="small text-body-secondary">
                      Search results{" "}
                      <strong className="text-body-emphasis">
                        {meta.totalRecords.toLocaleString()} Events
                      </strong>
                    </div>
                  </div>
                  {selectedTypes.length > 0 && (
                    <div className="d-flex flex-wrap gap-2 mt-2">
                      {selectedTypes.map((selected) => {
                        const type = eventFilters
                          .flatMap((group) => group.subEvents)
                          .find((item) => item.key === selected.key);
                        const label = type?.name ?? selected.filter.name;
                        return (
                          <button
                            key={selected.key}
                            type="button"
                            className="btn btn-sm border rounded-pill d-inline-flex align-items-center gap-2 px-3 py-2 bg-white text-body"
                            onClick={() => {
                              setSelectedTypes((current) =>
                                current.filter(
                                  (item) => item.key !== selected.key,
                                ),
                              );
                              setPage(1);
                            }}
                            aria-label={`Remove ${label} filter`}
                          >
                            <span>{label}</span>
                            <i
                              className="fa-solid fa-xmark text-secondary"
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Same table and footer pagination as the screener pages. */}
                <div ref={tableRef} style={{ scrollMarginTop: 120 }}>
                  <CommonTable
                    caption={`Market events, ${rangeText}`}
                    columns={columns}
                    data={isLoading || loadError ? [] : visibleEvents}
                    getRowGroup={getDateGroup}
                    emptyTitle={emptyTitle}
                    emptyMessage={emptyMessage}
                    emptyActionLabel={
                      hasActiveFilters ? "Reset filters" : undefined
                    }
                    onEmptyAction={() => {
                      setSelectedTypes([]);
                      setCompanySearch("");
                      setPage(1);
                    }}
                    itemLabel="events"
                    pagination
                    serverPagination
                    currentPage={page}
                    pageSize={perPage}
                    pageSizeOptions={pageSizeOptions}
                    paginationTotalPages={meta.totalPages}
                    paginationTotalRecords={meta.totalRecords}
                    onPageChange={goToPage}
                    onPageSizeChange={changePageSize}
                    syncPaginationWithUrl={false}
                    tableClassName="small"
                    containerClassName="border-0"
                    containerStyle={{ "--bs-border-radius-lg": "0.5rem" }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </BootstrapPageShell>
    </main>
  );
}
