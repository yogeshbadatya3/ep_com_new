import MarketCalendarDetails from "./market-calendar-details";
import { createRouteMetadata } from "../../route-metadata";
import {
  getAnnouncements,
  getCorporateActionCalendar,
  getDeals,
  getDeliverables,
  getInsiderTrading,
} from "../../../lib/services/stocks";

import { EVENT_TYPES } from "./event-types";
import { getBreadcrumbs } from "../../../lib/page-data";
import { siteUrl } from "../../../lib/routes";

export const metadata = createRouteMetadata("/market-calendar");

// Not on the live site, so this page has its own WebPage and breadcrumb
const pageUrl = `${siteUrl}/market-calendar`;
const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${pageUrl}#webpage`,
  url: pageUrl,
  name: metadata.openGraph.title,
  description: metadata.description,
  inLanguage: "en-IN",
  isPartOf: { "@id": `${siteUrl}/#website` },
  publisher: { "@id": `${siteUrl}/#organization` },
  breadcrumb: {
    "@type": "BreadcrumbList",
    itemListElement: getBreadcrumbs("/market-calendar").map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: item.href === "/" ? siteUrl : `${siteUrl}${item.href}`,
    })),
  },
};
// Today's date is worked out per request, and the shared Pagination reads
// search params.
export const dynamic = "force-dynamic";

// Rows-per-page choices, the same as the shared Pagination component's.
const PAGE_SIZE_OPTIONS = [25, 50, 100];
const TIMEOUT_MS = 15000;

const SOURCE_FETCHERS = {
  "Corporate Actions": (options) =>
    getCorporateActionCalendar({ ...options, mode: "all" }),
  Announcements: getAnnouncements,
  "Insider Trading": getInsiderTrading,
  "Block/Bulk Deals": (options) => getDeals({ ...options, kind: "all" }),
  Deliverables: getDeliverables,
};

// Sources whose API can return a single sub type.
const SUB_TYPE_FETCHERS = {
  "Corporate Actions": (sub, options) =>
    getCorporateActionCalendar({
      ...options,
      mode: "all",
      corporateActionId: sub.id,
    }),
  Announcements: (sub, options) =>
    getAnnouncements({ ...options, type: sub.name }),
  "Block/Bulk Deals": (sub, options) =>
    getDeals({ ...options, kind: String(sub.name).toLowerCase() }),
};

const countTotal = (result) => Number(result?.meta?.totalRecords) || 0;

// One API query per selected sub type, or one per source when nothing is
// selected. Each query fetches with the usual page/limit options.
function toQueries(filters) {
  if (!filters?.length) {
    return Object.entries(SOURCE_FETCHERS).map(([category, fetch]) => ({
      category,
      fetch,
    }));
  }

  return filters.flatMap(({ category, id, name }) => {
    const fetchSubType = SUB_TYPE_FETCHERS[category];
    if (fetchSubType && name) {
      return [
        { category, fetch: (options) => fetchSubType({ id, name }, options) },
      ];
    }
    const fetchSource = SOURCE_FETCHERS[category];
    return fetchSource ? [{ category, fetch: fetchSource }] : [];
  });
}

// Rows start..start+count of one query. The API pages by perPage, so the
// slice can span two of its pages. Its first page is already loaded (it
// gave the total), so it is reused instead of fetched again.
async function getQueryRows(query, firstApiPage, start, count, perPage, options) {
  const firstPage = Math.floor(start / perPage) + 1;
  const lastPage = Math.floor((start + count - 1) / perPage) + 1;
  const results = await Promise.all(
    Array.from({ length: lastPage - firstPage + 1 }, (_, index) => {
      const page = firstPage + index;
      return page === 1
        ? firstApiPage
        : query.fetch({ ...options, page, limit: perPage });
    }),
  );
  const offset = start - (firstPage - 1) * perPage;
  return results
    .flatMap((result) => (Array.isArray(result?.data) ? result.data : []))
    .slice(offset, offset + count)
    .map((row) => ({ ...row, _calendarCategory: query.category }));
}

export default function MarketCalendarPage() {
  // Event types of the named sources with their counts in the range. A
  // limit=1 request is enough, since the total comes back in
  // meta.totalRecords. The page asks for the slow Announcements types
  // separately, so the other types can show first.
  async function getMarketCalendarFiltersAction({
    dateFrom,
    dateTo,
    categoryNames = [],
  } = {}) {
    "use server";

    const countOptions = {
      dateFrom,
      dateTo,
      page: 1,
      limit: 1,
      timeoutMs: TIMEOUT_MS,
    };
    const categories = await Promise.all(
      EVENT_TYPES.filter((category) =>
        categoryNames.includes(category.name),
      ).map(async (category) => {
        const fetchSubType = SUB_TYPE_FETCHERS[category.name];

        if (category.subCategories.length && fetchSubType) {
          const counted = await Promise.all(
            category.subCategories.map(async (sub) => ({
              id: sub.id,
              name: sub.name,
              totalRecords: countTotal(await fetchSubType(sub, countOptions)),
            })),
          );
          return {
            name: category.name,
            totalRecords: counted.reduce(
              (total, sub) => total + sub.totalRecords,
              0,
            ),
            subCategories: counted,
          };
        }

        return {
          name: category.name,
          totalRecords: countTotal(
            await SOURCE_FETCHERS[category.name](countOptions),
          ),
          subCategories: [],
        };
      }),
    );
    return categories;
  }

  // One page of events. The selected queries are laid end to end, so page N
  // covers rows (N-1)*perPage.. of that combined list. Every query's first
  // API page is fetched together: it gives the totals and, for page 1, the
  // rows too, so page 1 needs a single round trip.
  async function getMarketCalendarEventsAction({
    dateFrom,
    dateTo,
    filters = [],
    page = 1,
    perPage = PAGE_SIZE_OPTIONS[0],
  } = {}) {
    "use server";

    const pageSize = PAGE_SIZE_OPTIONS.includes(Number(perPage))
      ? Number(perPage)
      : PAGE_SIZE_OPTIONS[0];
    const options = { dateFrom, dateTo, timeoutMs: TIMEOUT_MS };
    const queries = toQueries(filters);
    const firstApiPages = await Promise.all(
      queries.map((query) =>
        query.fetch({ ...options, page: 1, limit: pageSize }),
      ),
    );
    const allFailed = firstApiPages.every((result) => !result || result.error);
    const counts = firstApiPages.map(countTotal);
    const totalRecords = counts.reduce((total, count) => total + count, 0);
    const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
    const currentPage = Math.min(
      Math.max(1, Math.floor(Number(page)) || 1),
      totalPages,
    );
    const pageStart = (currentPage - 1) * pageSize;
    const pageEnd = pageStart + pageSize;

    const parts = [];
    let queryStart = 0;
    queries.forEach((query, index) => {
      const queryEnd = queryStart + counts[index];
      const from = Math.max(pageStart, queryStart);
      const to = Math.min(pageEnd, queryEnd);
      if (from < to) {
        parts.push(
          getQueryRows(
            query,
            firstApiPages[index],
            from - queryStart,
            to - from,
            pageSize,
            options,
          ),
        );
      }
      queryStart = queryEnd;
    });

    return {
      error: allFailed,
      data: (await Promise.all(parts)).flat(),
      meta: { totalRecords, totalPages, currentPage, perPage: pageSize },
    };
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type) => parts.find((item) => item.type === type)?.value;
  const initialDate = `${part("year")}-${part("month")}-${part("day")}`;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <MarketCalendarDetails
        initialDate={initialDate}
        description={metadata.description}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        eventCategoryNames={EVENT_TYPES.map((category) => category.name)}
        getMarketCalendarFiltersAction={getMarketCalendarFiltersAction}
        getMarketCalendarEventsAction={getMarketCalendarEventsAction}
      />
    </>
  );
}
