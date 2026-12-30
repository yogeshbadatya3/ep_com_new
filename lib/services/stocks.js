import "server-only";

import {
  cmotsHeaders,
  fetchCmotsJson,
  fetchCmotsRows,
} from "./clients/cmots-client";
import { fetchEquitypanditJson } from "./clients/equitypandit-client";

import { fetchEpJson } from "./clients/ep-origin-client";
import { getStockSlug } from "../routes";

export const stocksRevalidate = 900;
export const stockTickerRevalidate = 60;
export const eventCategoryRevalidate = 60;

const DEFAULT_TIMEOUT_MS = 8000;

export function upstreamHeaders() {
  return cmotsHeaders();
}

export async function searchCompany(
  search,
  { timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  const query = String(search || "").trim();

  if (!query) {
    return [];
  }

  const json = await fetchCmotsJson(`CompanySearch/${encodeURIComponent(query)}`, {
    revalidate: stocksRevalidate,
    timeoutMs,
  });

  return json?.success && Array.isArray(json.data) ? json.data : [];
}

export async function searchCompanyEquitypandit(
  search,
  { timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  const query = String(search || "").trim();

  if (!query) {
    return [];
  }

  const json = await fetchEquitypanditJson(`market-scans/stocks`, {
    params: { search: query },
    revalidate: stocksRevalidate,
    timeoutMs,
  });

  return json?.status && Array.isArray(json?.data?.dataList)
    ? json.data.dataList
    : [];
}
export async function getAskAnalystDetails(
  id,
  { timeoutMs = DEFAULT_TIMEOUT_MS, revalidate = stocksRevalidate } = {},
) {
  const normalizedId = String(id || "").trim();

  if (!normalizedId) {
    return null;
  }

  const json = await fetchEquitypanditJson(
    `explore/ask-analyst/${encodeURIComponent(normalizedId)}`,
    {
      revalidate,
      timeoutMs,
    },
  );

  if (!json?.status || !json?.data) {
    return null;
  }

  // Some upstream endpoints in this API return `data` as an array of rows
  // (see getStockQuote below) rather than a single object. Handle both.
  const data = Array.isArray(json.data) ? json.data[0] : json.data;

  return data ?? null;
}
export function getStockQuote(coCode, exchange = "nse", options) {
  const normalizedCode = String(coCode || "").trim();

  if (!normalizedCode) {
    return null;
  }

  return fetchQuote(
    `GetQuoteDetails/${encodeURIComponent(normalizedCode)}/${normalizeExchange(exchange)}`,
    options,
  );
}

export async function getCompanyBySlug(slug, options) {
  let decodedSlug = String(slug ?? "");
  try {
    decodedSlug = decodeURIComponent(decodedSlug);
  } catch {
    // Keep the original value when a malformed percent escape is supplied.
  }
  const normalizedSlug = getStockSlug(decodedSlug);

  if (!normalizedSlug) {
    return null;
  }

  // Resolve punctuation symbols through market search before legacy search.
  let punctuationMarketRows = [];
  if (decodedSlug.includes("&")) {
    const marketResults = await getMarketStocks({
      search: decodedSlug,
      perPage: 10,
      currentPage: 1,
      timeoutMs: options?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    });
    punctuationMarketRows = Array.isArray(marketResults?.data)
      ? marketResults.data
      : [];
    const exactMarketMatch = punctuationMarketRows.find(
      (item) => getStockSlug(item?.symbol) === normalizedSlug,
    );
    if (exactMarketMatch) {
      return {
        ...exactMarketMatch,
        Co_Code: exactMarketMatch.coCode ?? exactMarketMatch.Co_Code,
        Symbol: exactMarketMatch.symbol ?? exactMarketMatch.Symbol,
        lname: exactMarketMatch.coName ?? exactMarketMatch.lname,
      };
    }
  }

  const lookupTerms = [
    decodedSlug,
    decodedSlug.replace(/-and-/gi, "&"),
    decodedSlug.replace(/&/g, " and "),
    decodedSlug.replace(/&/g, "-and-"),
    decodedSlug.replace(/-/g, " "),
  ].map((term) => term.trim()).filter(Boolean);
  let results = [];
  for (const term of [...new Set(lookupTerms)]) {
    const matches = await searchCompany(term, options);
    results = [...results, ...matches];
    if (
      matches.some(
        (item) =>
          getStockSlug(item.Symbol ?? item.symbol) === normalizedSlug ||
          getStockSlug(getHistoricalDataCompanyName(item)) === normalizedSlug,
      )
    ) {
      break;
    }
  }

  if (!results.length) {
    return null;
  }

  const exactSymbol = results.find(
    (item) => getStockSlug(item.Symbol ?? item.symbol) === normalizedSlug,
  );

  if (exactSymbol) {
    return exactSymbol;
  }

  const exactBseCode = results.find(
    (item) =>
      String(
        item.BSECode ??
          item.bseCode ??
          item.Sc_Code ??
          item.sc_code ??
          item.SC_CODE ??
          "",
      ).trim() === decodedSlug.trim(),
  );

  if (exactBseCode) {
    return exactBseCode;
  }

  const exactSlug = results.find(
    (item) => getStockSlug(getHistoricalDataCompanyName(item)) === normalizedSlug,
  );

  if (exactSlug) {
    return exactSlug;
  }

  // CompanySearch can omit symbols containing punctuation (for example M&M).
  // Fall back to the market stock search, which powers the site header and
  // returns the same coCode needed by the share detail page.
  if (!punctuationMarketRows.length) {
    const marketResults = await getMarketStocks({
      search: decodedSlug,
      perPage: 10,
      currentPage: 1,
      timeoutMs: options?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    });
    punctuationMarketRows = Array.isArray(marketResults?.data)
      ? marketResults.data
      : [];
  }
  const marketRows = punctuationMarketRows;
  const exactMarketMatch = marketRows.find(
    (item) =>
      getStockSlug(item?.symbol) === normalizedSlug ||
      getStockSlug(item?.coName) === normalizedSlug,
  );

  if (exactMarketMatch) {
    return {
      ...exactMarketMatch,
      Co_Code: exactMarketMatch.coCode ?? exactMarketMatch.Co_Code,
      Symbol: exactMarketMatch.symbol ?? exactMarketMatch.Symbol,
      lname: exactMarketMatch.coName ?? exactMarketMatch.lname,
    };
  }

  // A single partial search result isn't enough to redirect an unknown URL.
  return !options?.exactOnly && results.length === 1 ? results[0] : null;
}

export function getNseHistoricalData(coCode, options) {
  return getStockQuote(coCode, "nse", options);
}

export function getBseHistoricalData(coCode, options) {
  return getStockQuote(coCode, "bse", options);
}

export async function getHistoricalData(coCode, options) {
  const [nseResult, bseResult] = await Promise.allSettled([
    getNseHistoricalData(coCode, options),
    getBseHistoricalData(coCode, options),
  ]);

  return {
    nse: nseResult.status === "fulfilled" ? nseResult.value : null,
    bse: bseResult.status === "fulfilled" ? bseResult.value : null,
  };
}

export async function getStockPageData(coCode, options) {
  const requests = {
    quote: getStockQuote(coCode, "nse", options),
    bseQuote: getStockQuote(coCode, "bse", options),
    ratings: getStockRatings(coCode, options),
    technicalScan: getStockTechnicalScan(coCode, options),
    chart: getPriceChartData(coCode, "nse", options),
    ratios: getKeyFinancialRatios(coCode, "S", options),
    quarterlyResults: getQuarterlyResults(coCode, 13, "S", options),
    quarterlyResultsConsolidated: getQuarterlyResults(coCode, 13, "C", options),
    profitAndLoss: getProfitAndLoss(coCode, "S", options),
    profitAndLossConsolidated: getProfitAndLoss(coCode, "C", options),
    balanceSheet: getBalanceSheet(coCode, "S", options),
    balanceSheetConsolidated: getBalanceSheet(coCode, "C", options),
    cashFlow: getCashFlow(coCode, "S", options),
    cashFlowConsolidated: getCashFlow(coCode, "C", options),
    shareholding: getShareHoldingPatternSummary(coCode, options),
    shareholdingPattern: getShareHoldingPattern(coCode, options),
    fundHoldings: getFundsHoldings(coCode, 10, options),
    corporateActions: getCorporateActions(coCode, options),
    management: getBoardOfDirectors(coCode, options),
    companyBackground: getCompanyBackground(coCode, options),
  };

  const entries = Object.entries(requests);
  const results = await Promise.allSettled(entries.map(([, request]) => request));

  return entries.reduce((data, [key], index) => {
    const result = results[index];
    data[key] =
      result.status === "fulfilled"
        ? result.value
        : key.toLowerCase().includes("quote")
          ? null
          : [];
    return data;
  }, {});
}

export async function getStockRatings(coCode, options) {
  const normalizedCode = String(coCode || "").trim();

  if (!normalizedCode) {
    return null;
  }

  const payload = await fetchEpJson(
    `market-scans/stocks/${encodeURIComponent(normalizedCode)}/ratings`,
    {
      revalidate: stocksRevalidate,
      ...options,
    },
  );

  return payload?.data?.data || payload?.data || payload;
}

export async function getStockTechnicalScan(coCode, options) {
  const normalizedCode = String(coCode || "").trim();

  if (!normalizedCode) {
    return null;
  }

  const payload = await fetchEquitypanditJson(
    `market-scans/stocks/${encodeURIComponent(normalizedCode)}`,
    {
      revalidate: stocksRevalidate,
      ...options,
    },
  );

  return payload?.data?.data || payload?.data || payload;
}

export async function getStockMarketPrediction(coCode, options = {}) {
  const normalizedCode = String(coCode || "").trim();

  if (!normalizedCode) {
    return null;
  }

  const payload = await fetchEpJson(
    `market-predictions/stock/${encodeURIComponent(normalizedCode)}`,
    {
      revalidate: stocksRevalidate,
      ...options,
    },
  );

  return payload?.status && payload?.data ? payload.data : null;
}

export async function getMarketBreadth(exchange = "NSE", options = {}) {
  const payload = await fetchEpJson("market-scans/market-breadth", {
    params: { exchange },
    revalidate: 60,
    ...options,
  });

  return payload?.status ? payload.data ?? null : null;
}


export function getHistoricalDataCompanyName(item) {
  return (
    item?.lname ||
    item?.LNAME ||
    item?.Lname ||
    item?.co_name ||
    item?.coName ||
    item?.companyName ||
    item?.sc_name ||
    ""
  );
}

export function getHistoricalDataSlug(companyName) {
  return String(companyName ?? "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/\b(limited|ltd|private|pvt)\b/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-+/g, "-");
}

export async function getPriceChartData(
  coCode,
  {
    exchange = "nse",
    mode = "h",
    unit = "Y",
    value = "5",
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = {},
) {
  const normalizedCode = String(coCode || "").trim();

  if (!normalizedCode) {
    return [];
  }

  const normalizedExchange = normalizeExchange(exchange);

  const normalizedMode = String(mode || "h")
    .trim()
    .toLowerCase();

  const normalizedUnit = String(unit || "Y")
    .trim()
    .toLowerCase();

  const normalizedValue = String(value || "5").trim();

  const rows = await fetchCmotsRows(
    `PricechartData/${normalizedMode}/${encodeURIComponent(
      normalizedCode,
    )}/${normalizedExchange}/${normalizedUnit}/${encodeURIComponent(
      normalizedValue,
    )}`,
    {
      revalidate: stocksRevalidate,
      timeoutMs,
    },
  );

  if (!Array.isArray(rows)) {
    return [];
  }

  return [...rows].sort(
    (a, b) =>
      new Date(b.upd_Date).getTime() -
      new Date(a.upd_Date).getTime(),
  );
}

export async function getMarketStocks({
  perPage = 10,
  currentPage = 1,
  search,
  minPrice,
  maxPrice,
  sectorCode,
  marketCapType,
  minMarketCap,
  maxMarketCap,
  pennyStockType,
  exchange,
  coCode,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  revalidate = stocksRevalidate,
} = {}) {
  try {
    const json = await fetchEpJson("market-scans/stocks", {
      params: {
        perPage,
        currentPage,
        search,
        minPrice,
        maxPrice,
        sectorCode,
        marketCapType,
        minMarketCap,
        maxMarketCap,
        pennyStockType,
        exchange,
        coCode,
      },
      revalidate,
      timeoutMs,
    });

    return {
      data: Array.isArray(json?.data?.dataList)
        ? json.data.dataList
        : [],
      meta: json?.data?.meta ?? {
        totalRecords: 0,
        totalPages: 0,
        currentPage,
        perPage,
      },
      error: false,
    };
  } catch (error) {
    return {
      data: [],
      meta: {
        totalRecords: 0,
        totalPages: 0,
        currentPage,
        perPage,
      },
      error: true,
    };
  }
}

export async function getMarketScanSectors({
  perPage = 10,
  currentPage = 1,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  revalidate = stocksRevalidate,
} = {}) {
  try {
    const json = await fetchEpJson("market-scans/sectors", {
      params: {
        perPage,
        currentPage,
      },
      revalidate,
      timeoutMs,
    });

    return Array.isArray(json?.data?.dataList)
      ? json.data.dataList
      : [];
  } catch (error) {
    console.error(
      "[getMarketScanSectors] Failed to fetch sectors:",
      error,
    );
    return [];
  }
}

export async function getSectorAnalysis({
  perPage = 10,
  currentPage = 1,
  search,
  sectorCode,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  revalidate = 60,
} = {}) {
  try {
    const json = await fetchEpJson("market-scans/sector-analysis", {
      params: {
        perPage,
        currentPage,
        search,
        sectorCode,
      },
      revalidate,
      timeoutMs,
    });

    return {
      data: Array.isArray(json?.data?.dataList)
        ? json.data.dataList
        : Array.isArray(json?.dataList)
          ? json.dataList
          : [],
      meta: json?.data?.meta ??
        json?.meta ?? {
          totalRecords: 0,
          totalPages: 0,
          currentPage,
          perPage,
        },
      error: false,
    };
  } catch (error) {
    console.error(
      "[getSectorAnalysis] Failed to fetch sector analysis:",
      error,
    );

    return {
      data: [],
      meta: {
        totalRecords: 0,
        totalPages: 0,
        currentPage,
        perPage,
      },
      error: true,
    };
  }
}

export async function getEventCategoryCounts({
  isin,
  dateFrom,
  dateTo,
  timeoutMs = 8000,
} = {}) {
  if (dateFrom || dateTo) {
    return getDatedEventCategoryCounts({
      isin,
      dateFrom,
      dateTo,
      timeoutMs,
    });
  }

  const json = await fetchEpJson("dashboard/event-category-counts", {
    params: {
      isin,
    },
    revalidate: stocksRevalidate,
    timeoutMs,
  });
  if (!json?.status) {
    return {
      data: [],
      meta: {
        totalRecords: 0,
        totalPages: 0,
        currentPage: 1,
        perPage: 0,
      },
    };
  }

  const data = Array.isArray(json?.data?.categories)
    ? json.data.categories
    : [];

  return {
    data,
    meta: json?.data?.meta ?? {
      totalRecords: data.reduce(
        (total, item) => total + (Number(item?.totalRecords) || 0),
        0,
      ),
      totalPages: data.length ? 1 : 0,
      currentPage: 1,
      perPage: data.length,
    },
  };
}

async function getDatedEventCategoryCounts({
  isin,
  dateFrom,
  dateTo,
  timeoutMs,
}) {
  const options = {
    isin,
    dateFrom,
    dateTo,
    page: 1,
    limit: 100,
    timeoutMs,
    revalidate: eventCategoryRevalidate,
  };

  const results = await Promise.allSettled([
    getCorporateActionCalendar({ ...options, mode: "all" }),
    getAnnouncements(options),
    getInsiderTrading(options),
    getDeals({ ...options, kind: "all" }),
    getDeliverables(options),
  ]);
  const failed = results.filter((result) => result.status === "rejected").length;
  const [corporateActions, announcements, insiderTrading, deals, deliverables] =
    results.map((result) =>
      result.status === "fulfilled" ? result.value : null,
    );

  const categories = [
    createGroupedEventCategory({
      id: "corporate-actions",
      name: "Corporate Actions",
      result: corporateActions,
      getId: (row) => row?.corporateActionId ?? row?.actionType,
      getName: (row) => row?.eventName ?? row?.actionType,
    }),
    createGroupedEventCategory({
      id: "announcements",
      name: "Announcements",
      result: announcements,
      getId: (row) =>
        row?.announcementType ?? row?.type ?? row?.category ?? "announcements",
      getName: (row) =>
        row?.announcementType ?? row?.type ?? row?.category ?? "Announcements",
    }),
    createSingleEventCategory(
      "insider-trading",
      "Insider Trading",
      insiderTrading,
    ),
    createGroupedEventCategory({
      id: "block-bulk-deals",
      name: "Block/Bulk Deals",
      result: deals,
      getId: (row) => row?.kind ?? row?.dealKind ?? row?.dealType ?? "all",
      getName: (row) =>
        row?.dealType ?? row?.dealKind ?? row?.kind ?? "Block/Bulk Deals",
    }),
    createSingleEventCategory("deliverables", "Deliverables", deliverables),
  ].filter((category) => category.totalRecords > 0);
  const allSourcesFailed =
    failed === results.length ||
    results.every(
      (result) => result.status === "fulfilled" && result.value?.error === true,
    );

  return {
    data: categories,
    error: allSourcesFailed,
    meta: {
      totalRecords: categories.reduce(
        (total, category) => total + category.totalRecords,
        0,
      ),
      totalPages: categories.length ? 1 : 0,
      currentPage: 1,
      perPage: categories.length,
    },
  };
}

function createGroupedEventCategory({ id, name, result, getId, getName }) {
  const groups = new Map();

  for (const row of Array.isArray(result?.data) ? result.data : []) {
    const groupId = getId(row);
    const groupName = String(getName(row) || "Event").trim();
    const key = String(groupId ?? groupName).trim().toLowerCase();
    const current = groups.get(key);

    if (current) {
      current.totalRecords += 1;
      continue;
    }

    groups.set(key, {
      id: groupId ?? key,
      name: groupName,
      totalRecords: 1,
    });
  }

  const subCategories = Array.from(groups.values()).sort(
    (a, b) => b.totalRecords - a.totalRecords,
  );
  const metaTotal = Number(result?.meta?.totalRecords);
  const groupedTotal = subCategories.reduce(
    (total, item) => total + item.totalRecords,
    0,
  );

  return {
    id,
    name,
    totalRecords: Number.isFinite(metaTotal) ? metaTotal : groupedTotal,
    subCategories,
  };
}

function createSingleEventCategory(id, name, result) {
  const totalRecords = Number(result?.meta?.totalRecords) || 0;

  return {
    id,
    name,
    totalRecords,
    subCategories: totalRecords
      ? [{ id, name, totalRecords }]
      : [],
  };
}

export async function getCorporateActionCalendar({
  isin,
  dateFrom,
  dateTo,
  corporateActionId,
  mode = "all",
  page = 1,
  limit = 25,
  timeoutMs = 8000,
  revalidate = stocksRevalidate,
} = {}) {
  const json = await fetchEpJson("corporate-actions/calendar", {
    params: {
      corporateActionId,
      mode,
      isin,
      from: dateFrom,
      to: dateTo,
      page,
      limit,
    },
    revalidate,
    timeoutMs,
  });

  if (!json?.status) {
    return {
      data: [],
      error: true,
      meta: {
        totalRecords: 0,
        totalPages: 0,
        currentPage: page,
        perPage: limit,
      },
    };
  }

  return {
    data: Array.isArray(json?.data?.dataList) ? json.data.dataList : [],
    meta: json?.data?.meta ?? {
      totalRecords: 0,
      totalPages: 0,
      currentPage: page,
      perPage: limit,
    },
  };
}

export function getAnnouncements({
  isin,
  dateFrom,
  dateTo,
  type,
  page = 1,
  limit = 25,
  timeoutMs = 8000,
  revalidate = stocksRevalidate,
} = {}) {
  return fetchStockEventList("announcements", {
    params: {
      type,
      isin,
      from: dateFrom,
      to: dateTo,
      page,
      limit,
    },
    page,
    limit,
    timeoutMs,
    revalidate,
  });
}

export function getInsiderTrading({
  isin,
  dateFrom,
  dateTo,
  page = 1,
  limit = 25,
  timeoutMs = 8000,
  revalidate = stocksRevalidate,
} = {}) {
  return fetchStockEventList("insider-trading", {
    params: {
      isin,
      from: dateFrom,
      to: dateTo,
      page,
      limit,
    },
    page,
    limit,
    timeoutMs,
    revalidate,
  });
}

export function getDeals({
  isin,
  dateFrom,
  dateTo,
  kind = "all",
  side,
  page = 1,
  limit = 25,
  timeoutMs = 8000,
  revalidate = stocksRevalidate,
} = {}) {
  return fetchStockEventList("deals", {
    params: {
      kind,
      side,
      isin,
      from: dateFrom,
      to: dateTo,
      page,
      limit,
    },
    page,
    limit,
    timeoutMs,
    revalidate,
  });
}

export function getDeliverables({
  isin,
  dateFrom,
  dateTo,
  page = 1,
  limit = 25,
  timeoutMs = 8000,
  revalidate = stocksRevalidate,
} = {}) {
  return fetchStockEventList("deliverables", {
    params: {
      isin,
      from: dateFrom,
      to: dateTo,
      page,
      limit,
    },
    page,
    limit,
    timeoutMs,
    revalidate,
  });
}

async function fetchStockEventList(
  path,
  {
    params,
    page = 1,
    limit = 25,
    timeoutMs = 8000,
    revalidate = stocksRevalidate,
  } = {},
) {
  const json = await fetchEpJson(path, {
    params,
    revalidate,
    timeoutMs,
  });

  if (!json?.status) {
    return {
      data: [],
      error: true,
      meta: {
        totalRecords: 0,
        totalPages: 0,
        currentPage: page,
        perPage: limit,
      },
    };
  }

  return {
    data: getEventDataList(json),
    meta: json?.data?.meta ?? {
      totalRecords: 0,
      totalPages: 0,
      currentPage: page,
      perPage: limit,
    },
  };
}

function getEventDataList(json) {
  if (Array.isArray(json?.data?.dataList)) {
    return json.data.dataList;
  }

  if (Array.isArray(json?.data?.data)) {
    return json.data.data;
  }

  if (Array.isArray(json?.data?.rows)) {
    return json.data.rows;
  }

  if (Array.isArray(json?.data?.items)) {
    return json.data.items;
  }

  if (Array.isArray(json?.data)) {
    return json.data;
  }

  return [];
}

export async function getPriceChartDataByPeriod(
  coCode,
  exchange = "nse",
  period = "5",
  { timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  const normalizedCode = String(coCode || "").trim();

  if (!normalizedCode) {
    return [];
  }

  return fetchCmotsRows(
    `PricechartData/i/${encodeURIComponent(normalizedCode)}/${normalizeExchange(exchange)}/y/${encodeSegment(period)}`,
    {
      revalidate: stocksRevalidate,
      timeoutMs,
    },
  );
}

// CompanyMaster is a 3.5 MB response and a cold call can take over 9 seconds,
// so it needs more than the default timeout.
export function getCompanyMaster({ timeoutMs = 15000 } = {}) {
  return fetchCmotsRows("CompanyMaster", { timeoutMs });
}

export function getBoardOfDirectors(coCode, options) {
  return fetchStockRows(`BoardOfDirectors/${encodeCode(coCode)}`, options);
}

export function getShareHoldingPattern(coCode, options) {
  return fetchStockRows(`ShareHoldPattern/${encodeCode(coCode)}`, options);
}

export function getShareHoldingPatternSummary(coCode, options) {
  return fetchStockRows(`ShareHoldPatternSummary/${encodeCode(coCode)}`, options);
}

export function getBalanceSheet(coCode, type = "S", options) {
  return fetchStockRows(`Balancesheet/${encodeCode(coCode)}/${encodeSegment(type)}`, options);
}

export function getProfitAndLoss(coCode, type = "S", options) {
  return fetchStockRows(`ProftandLoss/${encodeCode(coCode)}/${encodeSegment(type)}`, options);
}

export function getCashFlow(coCode, type = "consolidated", options) {
  return fetchStockRows(`CashFlow/${encodeCode(coCode)}/${normalizeCashFlowType(type)}`, options);
}

function normalizeCashFlowType(type) {
  const normalized = String(type || "").trim().toLowerCase();

  if (normalized === "s" || normalized === "standalone") {
    return "standalone";
  }

  return "consolidated";
}

export function getQuarterlyResults(coCode, period = 5, type = "S", options) {
  return fetchStockRows(
    `QuarterlyResults/${encodeCode(coCode)}/${encodeSegment(period)}/${encodeSegment(type)}`,
    options,
  );
}

export function getCompanyBackground(coCode, options) {
  return fetchStockRows(`CompBackground/${encodeCode(coCode)}`, options);
}

export function getDeliverableVolume({
  exchange = "BSE",
  coCode,
  period = "H",
  duration = "D",
  interval = 1,
  ...options
} = {}) {
  return fetchStockRows(
    `DeliverableVolume/${encodeSegment(exchange).toUpperCase()}/${encodeCode(coCode)}/${encodeSegment(period)}/${encodeSegment(duration)}/${encodeSegment(interval)}`,
    options,
  );
}

export function getFundsHoldings(coCode, limit = 10, options) {
  return fetchStockRows(`FundsHoldings/${encodeCode(coCode)}/${encodeSegment(limit)}`, options);
}

export async function getCorporateActions(coCode, options) {
  const normalizedCode = String(coCode || "").trim();

  if (!normalizedCode) {
    return [];
  }

  const actionRequests = [
    { corpactId: 1, tabId: "shares-acquisition" },
    { corpactId: 64, tabId: "board-meeting" },
    { corpactId: 65, tabId: "agm" },
    { corpactId: 2, tabId: "ex-dividend" },
  ];

  const results = await Promise.allSettled(
    actionRequests.map((action) =>
      getCorporateActionAnnouncements(normalizedCode, action, options),
    ),
  );

  const seen = new Set();

  return results
    .flatMap((result) => (result.status === "fulfilled" ? result.value : []))
    .filter((row) => {
      const key = JSON.stringify(row);

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });
}

async function getCorporateActionAnnouncements(coCode, action, options) {
  const firstPayload = await fetchCorporateActionAnnouncementPage(
    coCode,
    action.corpactId,
    1,
    options,
  );
  const totalPages = Math.min(Number(firstPayload?.data?.meta?.totalPages) || 1, 5);
  const additionalPayloads =
    totalPages > 1
      ? await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, index) =>
          fetchCorporateActionAnnouncementPage(
            coCode,
            action.corpactId,
            index + 2,
            options,
          ),
        ),
      )
      : [];
  const rows = [firstPayload, ...additionalPayloads].flatMap((payload) =>
    Array.isArray(payload?.data?.dataList) ? payload.data.dataList : [],
  );

  return rows.map((row) => ({
    ...row,
    _corpactId: action.corpactId,
    _tabId: action.tabId,
  }));
}

function fetchCorporateActionAnnouncementPage(coCode, corpactId, currentPage, options) {
  return fetchEquitypanditJson("announcements/get-corpevent-details", {
    params: {
      currentPage,
      corpact_id: corpactId,
      cocode: coCode,
    },
    revalidate: stocksRevalidate,
    ...options,
  });
}

export function getKeyFinancialRatios(coCode, type = "S", options) {
  return fetchStockRows(`KeyFinancialRatios/${encodeCode(coCode)}/${encodeSegment(type)}`, options);
}

export async function getMarketTickerQuotes(
  codes,
  { revalidate = stockTickerRevalidate, timeoutMs = 8000 } = {},
) {
  const cleanCodes = Array.isArray(codes) ? codes.filter(Boolean) : [];
  const results = await Promise.allSettled(
    cleanCodes.map((code) => getTickerQuote(code, revalidate, timeoutMs)),
  );

  return results
    .map((result) => (result.status === "fulfilled" ? result.value : null))
    .filter(Boolean);
}

async function fetchQuote(
  path,
  { revalidate = stocksRevalidate, timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  const json = await fetchCmotsJson(path, {
    revalidate,
    timeoutMs,
  });

  if (!json?.success || !Array.isArray(json.data)) {
    return null;
  }

  return json.data[0] ?? null;
}

function fetchStockRows(path, { timeoutMs = DEFAULT_TIMEOUT_MS, ...options } = {}) {
  if (path.includes("/undefined") || path.includes("/null") || path.includes("//")) {
    return [];
  }

  return fetchCmotsRows(path, {
    revalidate: stocksRevalidate,
    timeoutMs,
    ...options,
  });
}

async function getTickerQuote(code, revalidate, timeoutMs) {
  const quote = await fetchQuote(`GetQuoteDetails/${code}/bse`, {
    timeoutMs,
    revalidate,
  });

  if (!quote) {
    return null;
  }

  return {
    code,
    symbol: String(quote.symbol || quote.CompLname || code).trim(),
    price: Number(quote.price ?? 0),
    change: Number(quote.change ?? 0),
    priceDiff: Number(quote.Pricediff ?? 0),
    updatedAt: quote.Upd_Time || null,
  };
}

function normalizeExchange(exchange) {
  return String(exchange || "nse").trim().toLowerCase() === "bse"
    ? "bse"
    : "nse";
}

function encodeCode(coCode) {
  const value = String(coCode || "").trim();
  return value ? encodeURIComponent(value) : "undefined";
}

function encodeSegment(value) {
  return encodeURIComponent(String(value || "").trim());
}

export function historicalDataCacheHeaders() {
  return {
    "Cache-Control": "no-store",
  };
}
