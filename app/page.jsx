import { preload } from "react-dom";
import { getImageProps } from "next/image";
import {
  homeHeroImageProps,
  isHomeHeroPhoto,
} from "../lib/page-data/home-hero.mjs";
import { HomeDashboard } from "../components/home-dashboard";
import { loadHomeSections, summarizeMarketBreadth } from "../lib/page-data/home-sections.js";
import { createRouteMetadata } from "./route-metadata";
import { siteUrl } from "../lib/routes";
import { getLatestNews } from "../lib/services/news";
import { createHomeNewsLoader } from "../lib/page-data/home-news.mjs";

import {
  getTopGainers,
  getTopLosers,
  getMostActive,
  get52WeekHigh,
  get52WeekLow,
  getMarketScanRows,
  normalizeMarketScan,
} from "../lib/services/screeners";

import {
  getSectorAnalysis,
  getAnnouncements,
  getCorporateActionCalendar,
  getDeals,
  getDeliverables,
  getInsiderTrading,
  getMarketScanSectors,
  getMarketStocks,
  getStockRatings,
} from "../lib/services/stocks";

import { getOpenIpos } from "../lib/services/ipo";
import {
  getIndexChartData,
  getIndianIndices,
  getIndexConstituents,
} from "../lib/services/indices";
import { getGiftNiftyQuote } from "../lib/services/derivatives";
import { getRobots } from "../lib/seo-env.js";
import { getMarketLive } from "../lib/services/market-live";

const HOME_MARKET_INDICES = [
  {
    label: "NIFTY 50",
    coCode: "20559",
    exchange: "nse",
    href: "/indices/nifty-50",
  },
  {
    label: "SENSEX",
    coCode: "20558",
    exchange: "bse",
    href: "/indices/bse-sensex",
  },
  {
    label: "BANK NIFTY",
    coCode: "26753",
    exchange: "nse",
    href: "/indices/nifty-bank",
  },
  {
    label: "FIN NIFTY",
    coCode: "41384",
    exchange: "nse",
    href: "/indices/nifty-financial-services",
  },
  {
    label: "MIDCAP NIFTY",
    coCode: "75971",
    exchange: "nse",
    href: "/indices/nifty-midcap-select",
  },
  {
    label: "INDIA VIX",
    coCode: "29878",
    exchange: "nse",
    href: "/indices/india-vix",
  },
];

const pageUrl = `${siteUrl}/`;
// Page H1. The <title> and description below are the same as the live
// www.equitypandit.com home page.
const pageTitle = "Stock Market Today: Live NSE, BSE Updates";
const seoTitle = "Stock Market Today: NSE, BSE, Nifty & Sensex | EquityPandit";
const pageDescription =
  "Live Indian stock market news, NSE and BSE updates, Nifty and Sensex trends, share prices, analysis and IPO news.";
const shareImage = {
  url: "/images/brand/og-image.webp",
  width: 1200,
  height: 630,
  alt: "EquityPandit - Stock Market Today",
};

export const metadata = {
  ...createRouteMetadata("/"),

  // seoTitle already has the brand, so skip the layout template
  title: { absolute: seoTitle },

  description: pageDescription,

  keywords: [
    "stock market today",
    "live market updates",
    "NSE BSE market",
    "top gainers losers",
    "FII DII activity",
    "sector analysis",
    "IPO news",
    "Indian stock market",
    "Equitypandit market today",
  ],
  robots: getRobots(),
  alternates: {
    canonical: "/",
  },

  openGraph: {
    title: seoTitle,
    description: pageDescription,
    url: pageUrl,
    siteName: "EquityPandit",
    type: "website",
    locale: "en_IN",
    images: [shareImage],
  },

  twitter: {
    card: "summary_large_image",
    title: seoTitle,
    description: pageDescription,
    images: [shareImage.url],
  },
};

// export const revalidate = 0;
export const dynamic = "force-dynamic";

// Calendar data should not hold the entire homepage open when its upstream
// endpoint is slow. The client can retry/change dates independently.
const HOME_MARKET_CALENDAR_ACTION_TIMEOUT_MS = 8000;
const HOME_DATA_TIMEOUT_MS = 8000;
const HOME_IPO_TIMEOUT_MS = HOME_DATA_TIMEOUT_MS;

// Start the lead photo while WordPress resolves media and category details.
function preloadHomeHero(src) {
  if (!isHomeHeroPhoto(src)) return;
  const { props } = getImageProps({ src, alt: "", ...homeHeroImageProps });
  preload(props.src, {
    as: "image",
    imageSrcSet: props.srcSet,
    imageSizes: props.sizes,
    fetchPriority: "high",
  });
}

// These feeds use fixed public queries and no visitor-specific data.
const loadLatestNews = createHomeNewsLoader((onHeroImage) =>
  getLatestNews({
    perPage: 7,
    timeoutMs: HOME_DATA_TIMEOUT_MS,
    homeCards: true,
    onHeroImage,
  }),
);
const loadMustReads = createHomeNewsLoader(() =>
  getLatestNews({
    perPage: 4,
    homeCards: true,
    categorySlug: "must-reads",
    timeoutMs: HOME_DATA_TIMEOUT_MS,
  }),
);

const HOME_ADVANCE_DECLINE_SECTORS = [
  "Nifty IT",
  "Nifty Pharma",
  "Nifty Auto",
  "Nifty FMCG",
  "Nifty Realty",
  "Nifty Metal",
];
const HOME_WEEKLY_FULL_SECTOR_LIMIT = 1000;

async function safelyLoadHomeData(label, request, fallback) {
  try {
    return await request;
  } catch (error) {
    console.error(`Failed to load homepage ${label}:`, error);
    return fallback;
  }
}

function readMetric(source, keys) {
  for (const key of keys) {
    const value = source?.[key];
    if (value === undefined || value === null || value === "") continue;
    const number = Number(String(value).replace(/[,%\s]/g, ""));
    if (Number.isFinite(number)) return number;
  }

  return null;
}

function normalizedName(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/\bindex\b/g, "")
    .replace(/[^a-z0-9]/g, "");
}

async function getHomeAdvanceDeclineData(requestOptions) {
  const sectorAnalysis = await getSectorAnalysis({
    ...requestOptions,
    perPage: 100,
    currentPage: 1,
  });
  const sectorRows = Array.isArray(sectorAnalysis?.data)
    ? sectorAnalysis.data
    : [];

  return HOME_ADVANCE_DECLINE_SECTORS.map((name) => {
    const summary = sectorRows.find(
      (row) =>
        normalizedName(
          row?.sectorName ??
          row?.SectorName ??
          row?.indexName ??
          row?.IndexName ??
          row?.name ??
          row?.Name,
        ) === normalizedName(name),
    );
    return {
      name,
      advances: readMetric(summary, [
        "positiveCount",
        "positive_count",
        "ADV",
        "advances",
      ]),
      declines: readMetric(summary, [
        "negativeCount",
        "negative_count",
        "DEC",
        "declines",
      ]),
    };
  });
}

async function getHomeWeeklyOutlookSectors({
  perPage = HOME_WEEKLY_FULL_SECTOR_LIMIT,
} = {}) {
  return safelyLoadHomeData(
    "weekly outlook sectors",
    getMarketScanSectors({
      perPage,
      currentPage: 1,
      timeoutMs: HOME_DATA_TIMEOUT_MS,
    }),
    [],
  );
}

const HOME_CALENDAR_LATEST_EVENTS = 5;

function calendarEventValue(event, keys) {
  for (const key of keys) {
    const value = event?.[key];
    if (value !== undefined && value !== null && value !== "") {
      return String(value);
    }
  }
  return "";
}

// Same key for every plan of one fund: "Titanium Hybrid Long-Short Fund
// Direct Plan Growth" and "... Regular Plan IDCW Payout" -> "titanium hybrid
// long-short fund".
function calendarCompanyKey(company) {
  return String(company)
    .toLowerCase()
    .replace(/[\s-]+(direct|regular)(\s+plan)?\b.*$/, "")
    .replace(/\s*-\s*\(.*\)\s*$/, "")
    .trim();
}

// The latest events of one date across every calendar source, newest first,
// one per company. Built on the server so the browser gets only 5 small rows.
async function getHomeMarketCalendarLatest(date) {
  const options = {
    dateFrom: date,
    dateTo: date,
    page: 1,
    timeoutMs: HOME_MARKET_CALENDAR_ACTION_TIMEOUT_MS,
  };
  const sources = [
    // Corporate actions come unsorted, so fetch as many as allowed to find
    // the newest; the others come newest first or carry only a date.
    [
      "Corporate Actions",
      getCorporateActionCalendar({ ...options, limit: 100 }),
    ],
    ["Announcements", getAnnouncements({ ...options, limit: 25 })],
    ["Insider Trading", getInsiderTrading({ ...options, limit: 25 })],
    ["Block/Bulk Deals", getDeals({ ...options, kind: "all", limit: 25 })],
    ["Deliverables", getDeliverables({ ...options, limit: 25 })],
  ];
  const results = await Promise.all(
    sources.map(([label, request]) =>
      safelyLoadHomeData(`market calendar ${label}`, request, null),
    ),
  );

  const events = results.flatMap((result, sourceIndex) =>
    (Array.isArray(result?.data) ? result.data : []).map((event, rank) => {
      const time = Date.parse(
        calendarEventValue(event, [
          "announcementDate",
          "AnnouncementDate",
          "sourceDate",
          "SourceDate",
          "newsdate",
          "NewsDate",
          "eventDate",
          "EventDate",
          "tradeDate",
          "date",
          "Date",
        ]),
      );
      return {
        id: event?.id ?? null,
        company:
          calendarEventValue(event, [
            "companyName",
            "company",
            "coName",
            "company_name",
            "name",
            "title",
            "symbol",
          ]) || "Event",
        symbol: calendarEventValue(event, [
          "symbol",
          "ticker",
          "tradingSymbol",
          "scripCode",
        ]),
        type:
          calendarEventValue(event, [
            "eventName",
            "actionType",
            "corpact_desc",
            "corpactDesc",
            "CORP_ACTION_SHORT",
            "announcementType",
            "categoryName",
            "subCategoryName",
            "type",
            "dealType",
            "transactionType",
          ]).replace(/_/g, " ") || sources[sourceIndex][0],
        time: Number.isFinite(time) ? time : 0,
        rank,
        sourceIndex,
      };
    }),
  );

  const seenCompanies = new Set();
  const latest = events
    .sort(
      (a, b) =>
        b.time - a.time || a.rank - b.rank || a.sourceIndex - b.sourceIndex,
    )
    .filter(({ company }) => {
      const key = calendarCompanyKey(company);
      if (seenCompanies.has(key)) return false;
      seenCompanies.add(key);
      return true;
    })
    .slice(0, HOME_CALENDAR_LATEST_EVENTS)
    .map(({ id, company, symbol, type }) => ({ id, company, symbol, type }));

  return {
    data: latest,
    error: results.every((result) => !result || result.error === true),
  };
}

async function getHomeMarketBreadthAction(index) {
  "use server";

  const indexCodes = {
    "NIFTY 50": "20559",
    SENSEX: "20558",
    BANKNIFTY: "26753",
  };
  const selectedIndex = String(index || "").trim().toUpperCase();
  if (!Object.hasOwn(indexCodes, selectedIndex)) return null;

  const result = await safelyLoadHomeData(
    selectedIndex + " constituents",
    getIndexConstituents({
      coCode: indexCodes[selectedIndex],
      perPage: 100,
      timeoutMs: HOME_DATA_TIMEOUT_MS,
    }),
    null,
  );
  return summarizeMarketBreadth(result?.rows);
}

async function getHomeDashboardSection(section) {
  const requestOptions = { timeoutMs: HOME_DATA_TIMEOUT_MS };

  switch (section) {
    case "market-news":
      return safelyLoadHomeData(
        "all news",
        loadLatestNews(preloadHomeHero),
        [],
      );
    case "market-breadth":
      return getHomeMarketBreadthAction("NIFTY 50");
    case "market-live":
      return safelyLoadHomeData("market live", getMarketLive(), null);
    case "market-indices": {
      const quotes = await safelyLoadHomeData(
        "market index quotes",
        getIndianIndices(requestOptions),
        [],
      );
      return Array.isArray(quotes)
        ? quotes.filter((quote) => homeIndexCodes.has(quote.coCode))
        : [];
    }
    case "gift-nifty":
      return safelyLoadHomeData(
        "Gift Nifty quote",
        getGiftNiftyQuote(0, HOME_DATA_TIMEOUT_MS),
        null,
      );
    case "index-charts": {
      const chartEntries = await Promise.all(
        HOME_MARKET_INDICES.map(async (index) => [
          index.coCode,
          (await safelyLoadHomeData(
            `${index.label} intraday chart`,
            getIndexChartData({
              coCode: index.coCode,
              days: 1,
              exchange: index.exchange,
              intraday: true,
              timeoutMs: HOME_DATA_TIMEOUT_MS,
            }),
            [],
          )).map(({ date, price }) => ({ date, price })),
        ]),
      );
      return Object.fromEntries(chartEntries);
    }
    case "must-reads":
      return safelyLoadHomeData("must-reads news", loadMustReads(), []);
    case "market-action-tabs": {
      const options = {
        exchange: "nse",
        limit: 5,
        timeoutMs: HOME_DATA_TIMEOUT_MS,
      };
      // Other tabs already load on selection.
      const gainers = await safelyLoadHomeData(
        "top-gainers",
        getTopGainers({ ...options, period: "today" }),
        [],
      );
      return { "top-gainers": gainers };
    }
    case "ipo":
      return safelyLoadHomeData(
        "IPO data",
        getOpenIpos({ timeoutMs: HOME_IPO_TIMEOUT_MS }),
        [],
      );
    case "advance-decline":
      return safelyLoadHomeData(
        "advance/decline data",
        getHomeAdvanceDeclineData(requestOptions),
        [],
      );
    default:
      return null;
  }
}

const calendarFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const asOfFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});
const homeIndexCodes = new Set(
  HOME_MARKET_INDICES.map((index) => index.coCode),
);

export default function HomePage() {
  const pending = loadHomeSections(getHomeDashboardSection);
  const marketCalendarDate = calendarFormatter.format(new Date());
  const marketCalendarLatest = safelyLoadHomeData(
    "market calendar latest events",
    getHomeMarketCalendarLatest(marketCalendarDate),
    { data: [], error: true },
  );

  const giftNiftyDateParts = asOfFormatter.formatToParts(new Date());
  const giftNiftyPart = (type) =>
    giftNiftyDateParts.find((part) => part.type === type)?.value ?? "";
  const giftNiftyAsOf = `${giftNiftyPart("day")} ${giftNiftyPart(
    "month",
  )}, ${giftNiftyPart("year")}, ${giftNiftyPart("hour")}:${giftNiftyPart(
    "minute",
  )} ${giftNiftyPart("dayPeriod").toUpperCase()}`;

  async function getHomeMarketCalendarLatestAction({ date } = {}) {
    "use server";

    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date ?? ""))) {
      return { data: [], error: true };
    }
    return getHomeMarketCalendarLatest(date);
  }

  async function getHomeMarketActionAction({ tab, exchange = "nse" } = {}) {
    "use server";

    const options = {
      exchange,
      limit: 5,
      timeoutMs: HOME_DATA_TIMEOUT_MS,
    };

    switch (tab) {
      case "top-gainers":
        return getTopGainers({ ...options, period: "today" });
      case "top-losers":
        return getTopLosers({ ...options, period: "today" });
      case "most-active-stocks":
        return getMostActive(options);
      case "52-week-high":
        return get52WeekHigh(options);
      case "52-week-low":
        return get52WeekLow(options);
      default:
        return [];
    }
  }

  async function getHomeMarketScanAction({ scan, hLType, indexId } = {}) {
    "use server";

    if (!["fundamental", "technical", "near52"].includes(scan)) return [];
    const rows = await getMarketScanRows(
      scan,
      scan === "near52"
        ? { perPage: 5, currentPage: 1, hLType }
        : { perPage: 5, currentPage: 1, indexId },
    );
    const normalized = rows
      .map(normalizeMarketScan)
      .filter(Boolean)
      .slice(0, 5);
    if (scan === "near52") return normalized;

    return Promise.all(
      normalized.map(async (row) => {
        let payload;
        try {
          payload = await getStockRatings(row.coCode);
        } catch {
          return { ...row, ratingPillars: [] };
        }
        const source = payload?.data?.data || payload?.data || payload || {};
        const ratings = source?.ratings || source?.rating || source;
        const section = ratings?.[scan] || {};
        const pillars = Array.isArray(section?.breakdown?.pillars)
          ? section.breakdown.pillars
          : Object.entries(section?.scores || {}).map(([label, score]) => ({
            label,
            score: typeof score === "object" ? score.score : score,
            max: typeof score === "object" ? score.max : null,
          }));

        return {
          ...row,
          rating:
            (typeof section === "number" ? section : null) ??
            section?.rating ??
            section?.rawRating ??
            section?.overallRating ??
            ratings?.[`${scan}Rating`] ??
            source?.[`${scan}Rating`] ??
            row.rating ??
            "",
          ratingPillars: pillars.slice(0, 6).map((pillar) => ({
            label: pillar.label || pillar.name || pillar.id || "",
            score: Number(pillar.score),
            max: Number.isFinite(Number(pillar.max))
              ? Number(pillar.max)
              : null,
          })),
        };
      }),
    );
  }

  async function getHomeWeeklyOutlookSectorAction({ sectorCode } = {}) {
    "use server";

    if (!sectorCode) return [];

    const result = await getMarketStocks({
      sectorCode: String(sectorCode),
      perPage: 5,
      currentPage: 1,
      timeoutMs: HOME_DATA_TIMEOUT_MS,
    });

    return Array.isArray(result?.data) ? result.data : [];
  }

  async function getHomeWeeklyOutlookSectorsAction() {
    "use server";

    return getHomeWeeklyOutlookSectors({
      perPage: HOME_WEEKLY_FULL_SECTOR_LIMIT,
    });
  }

  async function getHomeDashboardSectionAction(section) {
    "use server";

    return getHomeDashboardSection(section);
  }

  /* ========================================================================
     JSON-LD
  ======================================================================== */
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    name: seoTitle,
    description: pageDescription,
    url: pageUrl,
    inLanguage: "en-IN",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "EquityPandit",
      url: siteUrl,
    },
    about: { "@id": `${siteUrl}/#organization` },
    publisher: { "@id": `${siteUrl}/#organization` },
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: `${siteUrl}${shareImage.url}`,
      width: shareImage.width,
      height: shareImage.height,
    },
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <HomeDashboard
        heading={pageTitle}
        marketCalendarDate={marketCalendarDate}
        pendingSections={pending}
        marketIndexDefinitions={HOME_MARKET_INDICES}
        giftNiftyAsOf={giftNiftyAsOf}
        marketBreadthData={pending["market-breadth"]}
        getMarketActionDataAction={getHomeMarketActionAction}
        getMarketScanDataAction={getHomeMarketScanAction}
        getWeeklyOutlookSectorAction={getHomeWeeklyOutlookSectorAction}
        getWeeklyOutlookSectorsAction={getHomeWeeklyOutlookSectorsAction}
        getHomeDashboardSectionAction={getHomeDashboardSectionAction}
        getHomeMarketBreadthAction={getHomeMarketBreadthAction}
        weeklyOutlookSectors={[]}
        marketCalendarLatest={marketCalendarLatest}
        getMarketCalendarLatestAction={getHomeMarketCalendarLatestAction}
      />
    </>
  );
}
