"use client";

import { useEffect, useState } from "react";

import { CommonTable } from "../../../../components/CommonTable";

import { getStockEventRowsAction } from "./stock-events-actions";

export default function CorporateActionsSection({
  categories,
  fallbackRows = [],
  coCode,
  isin,
  symbol,
}) {
  const [categoryRows] = useState(() =>
    categories?.length ? categories : buildFallbackCategories(fallbackRows),
  );
  const [expandedRows, setExpandedRows] = useState([]);
  const [eventMeta, setEventMeta] = useState(null);
  const [eventPage, setEventPage] = useState(1);
  const [eventPageSize, setEventPageSize] = useState(10);
  const [isRowsLoading, setIsRowsLoading] = useState(false);
  const [openCategoryKey, setOpenCategoryKey] = useState("");
  const [selectedEventKey, setSelectedEventKey] = useState("");
  const rows = getCategoryItems(categoryRows);
  const normalizedExpandedRows = normalizeEventRows(expandedRows);
  const activeCategory =
    rows.find((row) => row.eventKey === openCategoryKey) || rows[0] || null;
  const activeEvent =
    activeCategory?.children.find(
      (child) => child.eventKey === selectedEventKey,
    )?.event || activeCategory?.event;
  const activeEventName =
    activeCategory?.children.find(
      (child) => child.eventKey === selectedEventKey,
    )?.name || activeCategory?.name;
  const activeEventTotalRecords =
    activeCategory?.children.find(
      (child) => child.eventKey === selectedEventKey,
    )?.totalRecords || activeCategory?.totalRecords;

  useEffect(() => {
    if (!rows.length || openCategoryKey || selectedEventKey) {
      return;
    }

    const firstRow = rows[0];
    setOpenCategoryKey(firstRow.eventKey);

    if (firstRow.children.length) {
      loadEvent(firstRow.children[0].event, { page: 1 });
    } else {
      loadEvent(firstRow.event, { page: 1 });
    }
  }, [categoryRows]);

  const selectCategory = (row) => {
    if (row.eventKey === openCategoryKey) {
      return;
    }

    setOpenCategoryKey(row.eventKey);

    if (row.children.length) {
      loadEvent(row.children[0].event, { page: 1 });
    } else {
      loadEvent(row.event, { page: 1 });
    }
  };

  const toggleEvent = (event) => {
    if (event.eventKey === selectedEventKey) {
      return;
    }

    loadEvent(event, { page: 1 });
  };

  const loadEvent = async (
    event,
    { limit = eventPageSize, page = eventPage } = {},
  ) => {
    setOpenCategoryKey(event.category);
    setSelectedEventKey(event.eventKey);
    setEventPage(page);
    setEventPageSize(limit);
    setExpandedRows([]);
    setIsRowsLoading(true);

    try {
      if (event?.source === "legacy") {
        const eventRows = getFallbackRowsForEvent(fallbackRows, event);
        const start = (page - 1) * limit;
        setExpandedRows(eventRows.slice(start, start + limit));
        setEventMeta({
          currentPage: page,
          perPage: limit,
          totalRecords: eventRows.length,
        });
        return;
      }

      const result = await getStockEventRowsAction({
        coCode,
        event,
        isin,
        limit,
        page,
      });
      const nextRows = Array.isArray(result?.data) ? result.data : [];

      setExpandedRows(nextRows);
      setEventMeta(result?.meta || null);
    } finally {
      setIsRowsLoading(false);
    }
  };

  return (
    <section className="mt-3 mt-lg-4" id="corporate-actions">
      <article className="border rounded-3 bg-body overflow-hidden">
        <div className="px-3 py-3 border-bottom bg-body">
          <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div>
              <h2 className="fs-6 fw-bold mb-1 text-body-emphasis">
                {symbol || "Stock"} Corporate Actions
              </h2>
              <p className="small text-secondary mb-0">
                Track announcements, insider trades, deals and delivery data.
              </p>
            </div>
          </div>
        </div>
        {rows.length ? (
          <>
            <div className="px-3 px-md-4 pt-3 bg-body">
              <div
                aria-label="Corporate action categories"
                className="nav nav-tabs border-bottom d-flex flex-nowrap gap-4 overflow-x-auto overflow-y-hidden"
                role="tablist"
              >
                {rows.map((row) => {
                  const isActive = row.eventKey === activeCategory?.eventKey;

                  return (
                    <button
                      aria-selected={isActive}
                      className={`nav-link d-flex align-items-center gap-2 text-nowrap bg-transparent rounded-0 px-0 pb-2 ${
                        isActive
                          ? "active text-primary border-0 border-bottom border-2 border-primary fw-bold"
                          : "text-secondary border-0 fw-normal"
                      }`}
                      key={row.key}
                      onClick={() => selectCategory(row)}
                      role="tab"
                      type="button"
                    >
                      <span>{row.name}</span>
                      <span
                      // className={`badge rounded-pill d-flex align-items-center ${
                      //   isActive
                      //     ? "bg-primary-subtle text-primary"
                      //     : "bg-light text-secondary border"
                      // }`}
                      >
                        {row.totalRecords}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="bg-body px-3 px-md-4 py-2">
              {activeCategory?.children.length ? (
                <div
                  aria-label={`${activeCategory.name} types`}
                  className="d-flex flex-nowrap align-items-center gap-2 overflow-x-auto overflow-y-hidden"
                  role="tablist"
                >
                  {activeCategory.children.map((child) => {
                    const isChildActive = child.eventKey === selectedEventKey;

                    return (
                      <button
                        aria-selected={isChildActive}
                        className={`btn btn-sm rounded-pill d-inline-flex align-items-center gap-2 text-nowrap px-3 flex-shrink-0 ${
                          isChildActive
                            ? "btn-primary"
                            : "btn-outline-secondary bg-body text-body"
                        }`}
                        key={child.key}
                        onClick={() => toggleEvent(child.event)}
                        role="tab"
                        type="button"
                      >
                        <span className="text-nowrap">{child.name}</span>
                        <span className="small fw-normal lh-sm flex-shrink-0">
                          {child.totalRecords}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {selectedEventKey ? (
              <ExpandedRows
                eventMeta={eventMeta}
                eventPage={eventPage}
                eventPageSize={eventPageSize}
                eventName={activeEventName}
                eventTotalRecords={activeEventTotalRecords}
                isLoading={isRowsLoading}
                onPageChange={(page) => {
                  if (activeEvent) {
                    loadEvent(activeEvent, { page });
                  }
                }}
                onPageSizeChange={(limit) => {
                  if (activeEvent) {
                    loadEvent(activeEvent, { limit, page: 1 });
                  }
                }}
                rows={normalizedExpandedRows}
                selectedEventKey={selectedEventKey}
              />
            ) : (
              <div className="rounded-2 border bg-body px-3 py-3 small text-secondary">
                Select a tab to view data.
              </div>
            )}
          </>
        ) : (
          <div className="px-3 py-3 small text-secondary">
            Data is currently unavailable.
          </div>
        )}
      </article>
    </section>
  );
}

function ExpandedRows({
  eventMeta,
  eventName,
  eventPage,
  eventPageSize,
  eventTotalRecords,
  isLoading,
  onPageChange,
  onPageSizeChange,
  rows,
  selectedEventKey,
}) {
  const totalRecords =
    getMetaNumber(eventMeta, ["totalRecords", "total", "count"]) ||
    Number(eventTotalRecords) ||
    rows.length;
  const totalPages = getMetaNumber(eventMeta, [
    "totalPages",
    "pages",
    "pageCount",
  ]);
  const currentPage = getMetaNumber(eventMeta, ["currentPage", "page"]);
  const perPage = getMetaNumber(eventMeta, ["perPage", "limit", "pageSize"]);

  if (isLoading) {
    return (
      <div className="border rounded-3 bg-body px-3 py-4 text-center small text-secondary">
        Loading...
      </div>
    );
  }

  if (!rows?.length) {
    return (
      <div className="border rounded-3 bg-body px-3 py-4 text-center small text-secondary">
        Data is currently unavailable.
      </div>
    );
  }

  const isAnnouncements = selectedEventKey?.startsWith("announcements");
  const isDeals = selectedEventKey?.startsWith("block-bulk-deals");
  const isDeliverables = selectedEventKey === "deliverables";
  const isInsiderTrading = selectedEventKey === "insider-trading";
  const isCorporateAction = selectedEventKey?.startsWith("corporate-actions");
  const normalizedEventName = String(eventName || "").toLowerCase();
  const isBoardMeeting = normalizedEventName.includes("board");
  const isAgmEgm =
    normalizedEventName.includes("agm") || normalizedEventName.includes("egm");
  const isDividend = normalizedEventName.includes("dividend");
  const tableRows =
    isAnnouncements ||
    isBoardMeeting ||
    isAgmEgm ||
    isDeals ||
    isDeliverables ||
    isDividend ||
    isInsiderTrading ||
    isCorporateAction
      ? rows
      : rows.map((row) => {
          const dateField = row.fields?.find((field) =>
            field.label.toLowerCase().includes("date"),
          );

          const valueField = row.fields?.find((field) =>
            ["price", "value", "quantity", "delivery %"].includes(
              field.label.toLowerCase(),
            ),
          );

          return {
            ...row,
            detailFields: (row.fields || [])
              .filter(
                (field) =>
                  field.label !== dateField?.label &&
                  field.label !== valueField?.label,
              )
              .slice(0, 5),
            eventDate: dateField?.value || "-",
            eventValue: valueField?.value || row.primaryValue || "-",
          };
        });

  return (
    <CommonTable
      caption="Corporate action event details"
      columns={
        isAnnouncements
          ? ANNOUNCEMENT_EVENT_COLUMNS
          : isBoardMeeting || isAgmEgm
            ? MEETING_EVENT_COLUMNS
            : isDividend
              ? DIVIDEND_EVENT_COLUMNS
              : isCorporateAction
                ? CORPORATE_ACTION_DETAILS_COLUMNS
                : isDeals
                  ? DEAL_EVENT_COLUMNS
                  : isDeliverables
                    ? DELIVERABLE_EVENT_COLUMNS
                    : isInsiderTrading
                      ? INSIDER_TRADING_EVENT_COLUMNS
                      : CORPORATE_ACTION_EVENT_COLUMNS
      }
      compactMobile={false}
      containerClassName="border-top border-bottom border-start-0 border-end-0 rounded-0"
      data={tableRows}
      emptyMessage="Please check again later."
      emptyTitle="Data is currently unavailable"
      itemLabel="events"
      currentPage={currentPage || eventPage}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      pagination
      serverPagination={true}
      pageSize={perPage || eventPageSize}
      pageSizeOptions={[10, 25, 50]}
      paginationResetKey={selectedEventKey}
      paginationTotalPages={totalPages}
      paginationTotalRecords={totalRecords}
      responsiveClassName="overflow-auto"
      syncPaginationWithUrl={false}
      tableClassName="small"
      tableStyle={{
        minWidth:
          isAnnouncements ||
          isBoardMeeting ||
          isAgmEgm ||
          isDividend ||
          isCorporateAction
            ? 640
            : isDeals
              ? 720
              : 900,
      }}
    />
  );
}

function getMetaNumber(meta, keys) {
  for (const key of keys) {
    const value = Number(meta?.[key]);

    if (Number.isFinite(value) && value > 0) {
      return value;
    }
  }

  return undefined;
}

const ANNOUNCEMENT_EVENT_COLUMNS = [
  {
    key: "announcement",
    title: "Announcement",
    cellClassName: "px-3 py-3 text-body-emphasis",
    headerClassName: "px-3 py-3",
    render: (row) => (
      <div>
        <div className="small text-secondary mb-1">{row.eventDate || "-"}</div>
        <div className="fw-normal text-body-emphasis">{row.caption || "-"}</div>
        {row.details ? (
          <div className="small text-body mt-1">{row.details}</div>
        ) : null}
      </div>
    ),
  },
  {
    key: "attachmentUrl",
    title: "PDF",
    cellClassName: "px-3 py-3 text-end text-nowrap",
    headerClassName: "px-3 py-3 text-end",
    render: (row) =>
      row.attachmentUrl ? (
        <a
          aria-label={`Open PDF for ${row.caption || "announcement"}`}
          className="btn btn-sm btn-link p-0 text-body-emphasis"
          href={row.attachmentUrl}
          rel="noopener noreferrer"
          target="_blank"
          title="Open PDF"
        >
          <i className="fa-regular fa-file-pdf fs-5" aria-hidden="true" />
        </a>
      ) : (
        <span className="text-secondary">-</span>
      ),
  },
];

const MEETING_EVENT_COLUMNS = [
  {
    key: "eventDate",
    title: "Date",
    cellClassName: "px-3 py-3 text-body text-nowrap",
    headerClassName: "px-3 py-3",
  },
  {
    key: "agenda",
    title: "Agenda",
    cellClassName: "px-3 py-3 text-body-emphasis fw-normal",
    headerClassName: "px-3 py-3",
  },
];

const DIVIDEND_EVENT_COLUMNS = [
  {
    key: "exDate",
    title: "Ex-Date",
    cellClassName: "px-3 py-3 text-body text-nowrap",
    headerClassName: "px-3 py-3",
  },
  {
    key: "dividendType",
    title: "Type",
    cellClassName: "px-3 py-3 text-body-emphasis fw-normal",
    headerClassName: "px-3 py-3",
  },
  {
    key: "dividendAmount",
    title: "Dividend (Rs)",
    cellClassName: "px-3 py-3 text-body-emphasis fw-normal text-nowrap",
    headerClassName: "px-3 py-3 text-nowrap",
  },
];

const CORPORATE_ACTION_DETAILS_COLUMNS = [
  {
    key: "eventDate",
    title: "Date",
    cellClassName: "px-3 py-3 text-body text-nowrap",
    headerClassName: "px-3 py-3",
  },
  {
    key: "actionDetails",
    title: "Details",
    cellClassName: "px-3 py-3 text-body-emphasis",
    headerClassName: "px-3 py-3",
    render: (row) => (
      <div>
        <div className="fw-semibold">
          {row.caption || row.description || "-"}
        </div>
        {row.caption && row.description && row.caption !== row.description ? (
          <div
            className="small text-body mt-1"
            style={{
              display: "-webkit-box",
              WebkitBoxOrient: "vertical",
              WebkitLineClamp: 2,
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {row.description}
          </div>
        ) : null}
      </div>
    ),
  },
];

const DELIVERABLE_EVENT_COLUMNS = [
  {
    key: "eventDate",
    title: "Date",
    cellClassName: "px-2 py-3 text-body text-nowrap",
    headerClassName: "px-2 py-3",
  },
  {
    key: "deliveryPercent",
    title: "Delivery %",
    cellClassName: "px-2 py-3 text-body text-nowrap",
    headerClassName: "px-2 py-3",
  },
  {
    key: "deliverableVolume",
    title: "Deliverable Volume",
    cellClassName: "px-2 py-3 text-body text-nowrap",
    headerClassName: "px-2 py-3",
  },
  {
    key: "totalVolume",
    title: "Total Volume",
    cellClassName: "px-2 py-3 text-body text-nowrap",
    headerClassName: "px-2 py-3",
  },
  {
    key: "eventValue",
    title: "Value",
    cellClassName: "px-2 py-3 text-body text-nowrap",
    headerClassName: "px-2 py-3",
  },
];

const DEAL_EVENT_COLUMNS = [
  {
    key: "eventDate",
    title: "Date",
    cellClassName: "px-3 py-3 text-body text-nowrap",
    headerClassName: "px-3 py-3",
  },
  {
    key: "quantity",
    title: "Quantity",
    cellClassName: "px-3 py-3 text-body text-nowrap",
    headerClassName: "px-3 py-3",
  },
  {
    key: "price",
    title: "Price",
    cellClassName: "px-3 py-3 text-body text-nowrap",
    headerClassName: "px-3 py-3",
  },
];

const INSIDER_TRADING_EVENT_COLUMNS = [
  {
    key: "eventDate",
    title: "Date",
    cellClassName: "px-3 py-3 text-body text-nowrap",
    headerClassName: "px-3 py-3",
  },
  {
    key: "traderName",
    title: "Name",
    cellClassName: "px-3 py-3 text-body text-nowrap",
    headerClassName: "px-3 py-3",
  },
  {
    key: "transactionType",
    title: "Transaction",
    cellClassName: "px-3 py-3 text-body text-nowrap",
    headerClassName: "px-3 py-3",
  },
  {
    key: "holdingAfter",
    title: "Holding After",
    cellClassName: "px-3 py-3 text-body text-nowrap",
    headerClassName: "px-3 py-3",
  },
  {
    key: "holdingPercent",
    title: "Holding %",
    cellClassName: "px-3 py-3 text-body text-nowrap",
    headerClassName: "px-3 py-3",
  },
];

const CORPORATE_ACTION_EVENT_COLUMNS = [
  {
    key: "description",
    title: "Name",
    cellClassName: "px-3 py-3 text-body-emphasis",
    headerClassName: "px-3 py-3",
    render: (row) => row.description || row.companyName || "-",
  },
  {
    key: "badge",
    title: "Type",
    cellClassName: "px-2 py-3 text-nowrap",
    headerClassName: "px-2 py-3",
    render: (row) =>
      row.badge ? (
        <span className={`badge rounded-pill ${row.badgeClass}`}>
          {row.badge}
        </span>
      ) : (
        <span className="text-secondary">-</span>
      ),
  },
  {
    key: "eventDate",
    title: "Date",
    cellClassName: "px-2 py-3 text-body text-nowrap",
    headerClassName: "px-2 py-3",
  },
  {
    key: "eventValue",
    title: "Value",
    cellClassName: "px-2 py-3 text-body text-nowrap",
    headerClassName: "px-2 py-3",
  },
  {
    key: "details",
    title: "Details",
    cellClassName: "px-2 py-3",
    headerClassName: "px-2 py-3",
    render: (row) => (
      <div className="d-flex flex-wrap gap-2">
        {row.detailFields?.map((field, fieldIndex) => (
          <span
            className="badge rounded-pill bg-body-tertiary text-body border fw-normal"
            key={`${field.label}-${fieldIndex}`}
          >
            {field.label}: {field.value}
          </span>
        ))}

        {row.isin ? (
          <span className="badge rounded-pill bg-body-tertiary text-body border fw-normal">
            ISIN: {row.isin}
          </span>
        ) : null}

        {!row.detailFields?.length && !row.isin ? (
          <span className="small text-secondary">-</span>
        ) : null}
      </div>
    ),
  },
];

function getCategoryItems(categories) {
  return (Array.isArray(categories) ? categories : [])
    .filter((category) => Number(category?.totalRecords) > 0)
    .map((category, index) => {
      const categoryName = category?.name || "Category";
      const categorySlug = categoryToSlug(categoryName);
      const subCategories = Array.isArray(category?.subCategories)
        ? category.subCategories.filter(
            (item) => Number(item?.totalRecords) > 0,
          )
        : [];
      const childItems = subCategories;

      return {
        key: `category-${index}-${categoryName}`,
        children: childItems.map((item, childIndex) => {
          const child = getChildEvent(categorySlug, item);

          return {
            key: `subcategory-${index}-${childIndex}-${item?.name || item?.id}`,
            eventKey: child.eventKey,
            event: child.event,
            name: item?.name || "Sub Category",
            totalRecords: Number(item?.totalRecords) || 0,
            isChild: true,
          };
        }),
        eventKey: categorySlug,
        event: {
          category: categorySlug,
          eventKey: categorySlug,
        },
        name: categoryName,
        totalRecords: Number(category?.totalRecords) || 0,
      };
    });
}

function getFallbackRowsForEvent(rows, event) {
  const fallbackRows = Array.isArray(rows) ? rows : [];
  const corporateActionId = Number(event?.corporateActionId);

  if (!Number.isFinite(corporateActionId)) {
    return fallbackRows;
  }

  return fallbackRows.filter(
    (row) => Number(row?._corpactId) === corporateActionId,
  );
}

function buildFallbackCategories(rows) {
  const groups = (Array.isArray(rows) ? rows : []).reduce((items, row) => {
    const id = Number(row?._corpactId) || row?.CORP_ACTION_SHORT || "legacy";
    const key = String(id);
    const name =
      cleanText(row?.CORP_ACTION_SHORT) ||
      cleanText(row?.corpact_desc) ||
      cleanText(row?._tabId) ||
      "Corporate Actions";

    if (!items.has(key)) {
      items.set(key, {
        id,
        name,
        source: "legacy",
        totalRecords: 0,
      });
    }

    items.get(key).totalRecords += 1;
    return items;
  }, new Map());
  const subCategories = Array.from(groups.values());

  if (!subCategories.length) {
    return [];
  }

  return [
    {
      name: "Corporate Actions",
      subCategories,
      totalRecords: subCategories.reduce(
        (total, item) => total + item.totalRecords,
        0,
      ),
    },
  ];
}

function getChildEvent(categorySlug, item) {
  if (categorySlug === "corporate-actions" && item?.id) {
    return {
      eventKey: `${categorySlug}:${item.id}`,
      event: {
        category: categorySlug,
        corporateActionId: Number(item.id),
        eventKey: `${categorySlug}:${item.id}`,
        source: item.source,
      },
    };
  }

  if (categorySlug === "announcements") {
    const type = item?.name || "";

    return {
      eventKey: `${categorySlug}:${type}`,
      event: {
        announcementType: type,
        category: categorySlug,
        eventKey: `${categorySlug}:${type}`,
      },
    };
  }

  if (categorySlug === "block-bulk-deals") {
    const kind = String(item?.name || "all")
      .trim()
      .toLowerCase();

    return {
      eventKey: `${categorySlug}:${kind}`,
      event: {
        category: categorySlug,
        dealKind: kind,
        eventKey: `${categorySlug}:${kind}`,
      },
    };
  }

  return {
    eventKey: categorySlug,
    event: {
      category: categorySlug,
      eventKey: categorySlug,
    },
  };
}

function categoryToSlug(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "")
    .replace(/\//g, "-")
    .replace(/\s+/g, "-");
}

function normalizeEventRows(rows) {
  return (Array.isArray(rows) ? rows : []).map((row, index) => {
    const companyName =
      cleanText(
        getFirstValue(row, [
          "companyName",
          "company",
          "coName",
          "co_name",
          "company_name",
          "companyname",
          "clientCompanyName",
          "lname",
          "LNAME",
          "COMPNAME",
          "S_NAME",
        ]),
      ) ||
      cleanText(
        getFirstValue(row, ["symbol", "Symbol", "SYMBOL", "scripName"]),
      ) ||
      "Company";
    const symbol = cleanText(
      getFirstValue(row, [
        "symbol",
        "Symbol",
        "SYMBOL",
        "scripCode",
        "SCRIPCODE",
      ]),
    );
    const industry = cleanText(
      getFirstValue(row, ["industry", "sector", "industryName"]),
    );
    const side = cleanText(
      getFirstValue(row, ["side", "buySell", "transactionSide"]),
    ).toUpperCase();
    const type = cleanText(
      getFirstValue(row, [
        "transactionType",
        "announcementType",
        "categoryName",
        "subCategoryName",
        "eventName",
        "type",
        "actionType",
        "corpact_desc",
        "corpactDesc",
        "corpActDesc",
        "CORP_ACTION_SHORT",
        "_tabId",
        "kind",
      ]),
    );
    const badge = side || type;
    const trader = cleanText(getFirstValue(row, ["trader", "traderName"]));
    const client = cleanText(getFirstValue(row, ["client", "clientName"]));
    const primaryValue = trader || client;
    const caption =
      cleanText(row?.caption) ||
      cleanText(row?.Caption) ||
      cleanText(row?.heading) ||
      cleanText(row?.Heading) ||
      cleanText(row?.title) ||
      cleanText(row?.Title) ||
      cleanText(row?.subject) ||
      cleanText(row?.Subject) ||
      cleanText(row?.SUBJECT) ||
      cleanText(row?.purpose) ||
      cleanText(row?.Purpose) ||
      cleanText(row?.corpact_desc) ||
      cleanText(row?.corpactDesc) ||
      cleanText(row?.corpActDesc) ||
      cleanText(row?.CORP_ACTION_SHORT) ||
      cleanText(row?.details) ||
      cleanText(row?.Details) ||
      cleanText(row?.DETAILS) ||
      cleanText(row?.description) ||
      cleanText(row?.CAPTION);
    const description =
      cleanText(row?.heading) ||
      cleanText(row?.Heading) ||
      cleanText(row?.title) ||
      cleanText(row?.Title) ||
      cleanText(row?.announcement) ||
      cleanText(row?.Announcement) ||
      cleanText(row?.remarks) ||
      cleanText(row?.Remarks) ||
      cleanText(row?.details) ||
      cleanText(row?.Details) ||
      cleanText(row?.DETAILS) ||
      cleanText(row?.description) ||
      cleanText(row?.Description) ||
      cleanText(row?.subject) ||
      cleanText(row?.Subject) ||
      cleanText(row?.SUBJECT) ||
      cleanText(row?.caption) ||
      cleanText(row?.Caption) ||
      cleanText(row?.CAPTION) ||
      cleanText(row?.purpose) ||
      cleanText(row?.Purpose) ||
      cleanText(row?.corpact_desc) ||
      cleanText(row?.corpactDesc) ||
      cleanText(row?.corpActDesc) ||
      cleanText(row?.CORP_ACTION_SHORT);
    const eventDate = formatDateTime(
      getFirstValue(row, [
        "eventDate",
        "EventDate",
        "announcementDate",
        "AnnouncementDate",
        "sourceDate",
        "SourceDate",
        "effectiveFromDate",
        "EffectiveFromDate",
        "SDATE",
        "date",
        "Date",
        "newsdate",
        "NewsDate",
        "NEWSDATE",
        "exDate",
        "EXDATE",
        "xDate",
        "XDATE",
        "recordDate",
        "RecordDate",
        "RECORDDATE",
        "RECRD_DATE",
        "meetingDate",
        "MeetingDate",
        "MEETINGDATE",
        "EF_FROMDATE",
      ]),
    );

    return {
      agenda:
        formatValue(
          getFirstValue(row, [
            "agenda",
            "meetingType",
            "purpose",
            "Purpose",
            "caption",
            "Caption",
            "CAPTION",
            "subject",
            "Subject",
            "SUBJECT",
            "details",
            "Details",
            "DETAILS",
            "description",
            "Description",
          ]),
        ) || "-",
      attachmentUrl: normalizeUrl(
        getFirstValue(row, [
          "attachmentUrl",
          "attachment",
          "pdfUrl",
          "fileUrl",
          "documentUrl",
          "downloadUrl",
          "url",
          "link",
        ]),
      ),
      badge,
      badgeClass: getBadgeClass(side || badge),
      caption,
      companyName,
      description,
      details:
        cleanText(row?.details) ||
        cleanText(row?.description) ||
        cleanText(row?.announcement) ||
        "-",
      deliverableVolume: formatValue(
        getFirstValue(row, ["deliverableVolume", "deliverableQty"]),
      ),
      deliveryPercent: formatValue(
        getFirstValue(row, ["deliveryPercent", "deliverablePercent"]),
        "%",
      ),
      dividendAmount: formatValue(
        getFirstValue(row, [
          "dividend",
          "dividendAmount",
          "dividendPerShare",
          "Dividend",
          "DIVIDEND",
          "dividend_amount",
          "amount",
          "Amount",
          "value",
          "Value",
        ]),
      ),
      dividendType:
        formatValue(
          getFirstValue(row, [
            "dividendType",
            "type",
            "actionType",
            "purpose",
            "Purpose",
            "corpact_desc",
            "CORP_ACTION_SHORT",
            "_tabId",
          ]),
        ) || "-",
      eventDate,
      eventValue: formatValue(
        getFirstValue(row, [
          "value",
          "Value",
          "deliverableValue",
          "totalValue",
          "turnover",
          "amount",
          "Amount",
        ]),
      ),
      exDate: formatDate(
        getFirstValue(row, [
          "exDate",
          "EXDATE",
          "xDate",
          "XDATE",
          "ex_date",
          "EX_DATE",
          "effectiveFromDate",
          "EF_FROMDATE",
          "date",
        ]),
      ),
      fields: buildDetailFields(row),
      holdingAfter: formatValue(
        getFirstValue(row, ["holdingAfter", "postTransactionHolding"]),
      ),
      holdingPercent: formatValue(
        getFirstValue(row, ["holdingPercent", "holdingPercentage"]),
        "%",
      ),
      id:
        row?.id ||
        row?._id ||
        `${getFirstValue(row, ["eventDate", "date", "announcementDate", "newsdate", "SDATE", "EXDATE"]) || "event"}-${index}`,
      industry,
      initial: getInitial(companyName || symbol),
      isin: cleanText(getFirstValue(row, ["isin", "ISIN", "isinCode"])),
      price: formatValue(
        getFirstValue(row, ["price", "avgPrice", "averagePrice"]),
      ),
      primaryLabel: trader ? "Trader" : "Client",
      primaryValue,
      quantity: formatValue(
        getFirstValue(row, ["quantity", "qty", "shares", "volume"]),
      ),
      symbol,
      totalVolume: formatValue(getFirstValue(row, ["totalVolume", "volume"])),
      traderName: trader || client || "-",
      transactionType: type || "-",
    };
  });
}

function buildDetailFields(row) {
  const fields = [
    detailField(
      "Announcement Type",
      getFirstValue(row, [
        "announcementType",
        "categoryName",
        "subCategoryName",
        "corpact_desc",
        "corpactDesc",
        "CORP_ACTION_SHORT",
        "_tabId",
      ]),
    ),
    detailField(
      "Subject",
      getFirstValue(row, [
        "subject",
        "Subject",
        "title",
        "Title",
        "heading",
        "Heading",
        "caption",
        "Caption",
        "CAPTION",
        "purpose",
        "Purpose",
        "SUBJECT",
      ]),
    ),
    detailField(
      "Description",
      getFirstValue(row, [
        "description",
        "Description",
        "details",
        "Details",
        "DETAILS",
        "remarks",
        "Remarks",
        "announcement",
        "Announcement",
        "corpact_desc",
        "corpactDesc",
        "CORP_ACTION_SHORT",
      ]),
    ),
    detailField(
      "Transaction",
      getFirstValue(row, ["transactionType", "transaction", "type"]),
    ),
    detailField(
      "Quantity",
      getFirstValue(row, ["quantity", "qty", "shares", "volume"]),
    ),
    detailField(
      "Transaction Date",
      getFirstValue(row, ["transactionDate", "tradeDate"]),
    ),
    detailField(
      "Exchange Date",
      getFirstValue(row, [
        "exchangeDate",
        "eventDate",
        "EventDate",
        "date",
        "Date",
        "SDATE",
        "newsdate",
        "NewsDate",
      ]),
    ),
    detailField(
      "Holding After",
      getFirstValue(row, ["holdingAfter", "postTransactionHolding"]),
    ),
    detailField(
      "Holding %",
      getFirstValue(row, ["holdingPercent", "holdingPercentage"]),
    ),
    detailField(
      "Transaction %",
      getFirstValue(row, ["transactionPercent", "transactionPercentage"]),
    ),
    detailField("Delivery %", getFirstValue(row, ["deliveryPercent"]), "%"),
    detailField(
      "Deliverable Volume",
      getFirstValue(row, ["deliverableVolume"]),
    ),
    detailField("Total Volume", getFirstValue(row, ["totalVolume"])),
    detailField(
      "Price",
      getFirstValue(row, ["price", "avgPrice", "averagePrice"]),
    ),
    detailField(
      "Value",
      getFirstValue(row, [
        "value",
        "Value",
        "dealValue",
        "deliverableValue",
        "totalValue",
        "amount",
        "Amount",
      ]),
    ),
    detailField(
      "Record Date",
      getFirstValue(row, [
        "recordDate",
        "RecordDate",
        "RECORDDATE",
        "record_date",
        "RECRD_DATE",
      ]),
    ),
    detailField(
      "Ex Date",
      getFirstValue(row, [
        "exDate",
        "EXDATE",
        "EX_DATE",
        "xDate",
        "XDATE",
        "ex_date",
      ]),
    ),
    detailField(
      "Meeting Date",
      getFirstValue(row, [
        "meetingDate",
        "MeetingDate",
        "MEETINGDATE",
        "EF_FROMDATE",
      ]),
    ),
    detailField(
      "Date",
      getFirstValue(row, [
        "announcementDate",
        "AnnouncementDate",
        "sourceDate",
        "SourceDate",
        "effectiveFromDate",
        "EffectiveFromDate",
        "SDATE",
        "newsdate",
        "NewsDate",
      ]),
    ),
  ].filter(Boolean);

  return fields.slice(0, 10);
}

function detailField(label, value, suffix = "") {
  const formatted = formatValue(value, suffix);

  if (!formatted) {
    return null;
  }

  return { label, value: formatted };
}

function getFirstValue(row, keys) {
  for (const key of keys) {
    if (row?.[key] !== undefined && row?.[key] !== null && row?.[key] !== "") {
      return row[key];
    }
  }

  return "";
}

function getBadgeClass(value) {
  const normalized = String(value || "")
    .trim()
    .toLowerCase();

  if (normalized === "buy") {
    return "text-bg-success";
  }

  if (normalized === "sell") {
    return "text-bg-danger";
  }

  return "bg-body border text-body";
}

function getInitial(value) {
  return cleanText(value).charAt(0).toUpperCase() || "S";
}

function formatValue(value, suffix = "") {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  const text = cleanText(value);

  if (!text) {
    return "";
  }

  const dateValue = formatDateValue(text);

  if (dateValue) {
    return dateValue;
  }

  const number = Number(String(value).replace(/,/g, ""));

  if (Number.isFinite(number) && text.match(/^-?[\d,.]+$/)) {
    return `${number.toLocaleString("en-IN")}${suffix}`;
  }

  return suffix && !text.endsWith(suffix) ? `${text}${suffix}` : text;
}

function cleanText(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeUrl(value) {
  const text = cleanText(value);
  const markdownUrl = text.match(/\]\((https?:\/\/[^)]+)\)/i);

  if (markdownUrl?.[1]) {
    return markdownUrl[1];
  }

  const plainUrl = text.match(/https?:\/\/\S+/i);

  return plainUrl?.[0] || "";
}

function formatDate(value) {
  if (!value) {
    return "";
  }

  return formatDateValue(value) || String(value).trim();
}

function formatDateTime(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return formatDate(value);
  }

  const dateText = date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timeText = date
    .toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\s/g, "")
    .toUpperCase();

  return `${dateText} | ${timeText}`;
}

function formatDateValue(value) {
  if (
    !String(value || "").match(
      /\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/,
    )
  ) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
