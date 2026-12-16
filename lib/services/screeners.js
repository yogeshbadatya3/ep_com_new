import "server-only";

import { apiUrl, CMOTS_ORIGIN, UNICORN_V1_ORIGIN } from "../server-api-config";
import { requestJson } from "../api/request-manager.mjs";
import { fetchCmotsRows } from "./clients/cmots-client";
import { fetchEquitypanditJson } from "./clients/equitypandit-client";
import { fetchEpJson } from "./clients/ep-origin-client";
import { getStockQuote } from "./stocks";

export const screenersRevalidate = 60;

export async function getMarketScanRows(scan, filters = {}, options = {}) {
  return extractMarketScanRows(await getMarketScanPayload(scan, filters, options));
}

// Raw API response for a scan; rows plus data.meta (e.g. lastUpdatedAt)
export async function getMarketScanPayload(scan, filters = {}, options = {}) {
  const common = {
    perPage: 5,
    currentPage: 1,
    exchange: "nse",
    ...filters,
  };

  if (scan === "near52") {
    return fetchEpJson("market-scans/near-52w-high-low", {
      revalidate: screenersRevalidate,
      ...options,
      params: { perPage: common.perPage, currentPage: common.currentPage, hLType: common.hLType },
    });
  }

  if (scan === "fundamental" || scan === "technical") {
    const rating = scan === "fundamental" ? "fundamental" : "technical";
    return fetchEpJson(
      `market-scans/indices/${common.indexId || 26753}/top-${rating}-rating-stocks`,
      { revalidate: screenersRevalidate, ...options },
    );
  }

  const paths = {
    gap: ["market-scans/gap-up-down", { gapType: common.gapType, gapStatus: common.gapStatus }],
    morning: ["market-scans/morning-clues", { type: common.type }],
    circuit: ["market-scans/circuit-upper-lower", { performersType: common.performersType }],
    performance: ["market-scans/out-under-performers", { performersType: common.performersType, duration: common.duration }],
    trend: ["market-scans/continuous-up-down-trend", { upDownTrendType: common.upDownTrendType }],
  };
  const config = paths[scan];
  if (!config) return null;

  return fetchEpJson(config[0], {
    revalidate: screenersRevalidate,
    ...options,
    params: {
      perPage: common.perPage,
      currentPage: common.currentPage,
      exchange: common.exchange,
      ...config[1],
    },
  });
}

export function extractMarketScanRows(payload) {
  const candidates = [
    payload?.data?.dataList,
    payload?.data?.rows,
    payload?.data?.data,
    payload?.data,
    payload?.result?.data,
    payload?.result,
    payload,
  ];
  return candidates.find(Array.isArray) || [];
}

export function normalizeMarketScan(row) {
  const price = getNumber(row, ["price", "Price", "close", "Close", "close_price", "ltp", "LTP"]);
  const change = getNumber(row, ["change", "Change", "netchg", "NetChg", "diff", "Diff"]);
  const name = getString(row, ["name", "companyName", "company_name", "lname", "Lname", "lableName", "co_name", "Co_Name", "coName", "symbol", "Symbol"]);
  if (!name) return null;

  return {
    id: getString(row, ["id", "co_code", "coCode", "sc_code", "symbol", "Symbol"]) || name,
    name,
    symbol: getString(row, ["symbol", "Symbol", "ticker", "securityCode"]),
    coCode: getString(row, ["coCode", "co_code", "Co_Code", "CO_CODE"]),
    price,
    change,
    percent: getNumber(row, ["percent", "percentage", "changePercent", "pChange", "perchg","chng", "PerChg"]),
    open: getNumber(row, ["open", "Open", "open_price", "openPrice", "Open_Price"]),
    high: getNumber(row, ["high", "High", "high_price", "highPrice", "DayHigh"]),
    low: getNumber(row, ["low", "Low", "low_price", "lowPrice", "DayLow"]),
    previousClose: getNumber(row, ["previousClose", "prevClose", "PrevClose", "prev_close", "prv_price"]),
    weekHigh: getNumber(row, ["weekHigh", "52WeekHigh", "high52", "N52HIGH", "B52HIGH", "HI_52_WK"]),
    weekLow: getNumber(row, ["weekLow", "52WeekLow", "low52", "N52LOW", "B52LOW", "LO_52_WK"]),
    volume: getNumber(row, ["volume", "Volume", "vol_traded", "net_trdqty"]),
    rating: getString(row, ["rating", "Rating", "overallRating", "technicalRating", "fundamentalRating", "recommendation"]),
  };
}

export function getMarketMoverApi(slug, exchange, period, options = {}) {
  const market = normalizeExchange(exchange);
  const index = market === "bse" ? "bse_sensex" : "nifty";
  const limit = Number.isInteger(options.limit)
    ? Math.min(Math.max(options.limit, 1), 1000)
    : 100;
  const currentPage = Number.isInteger(options.currentPage)
    ? Math.max(options.currentPage, 1)
    : 1;
  const perPage = Number.isInteger(options.perPage)
    ? Math.min(Math.max(options.perPage, 1), 1000)
    : 100;

  if (slug === "penny-stocks-list-in-india") {
    return `${apiUrl(UNICORN_V1_ORIGIN, "market-scans/stocks")}?perPage=${perPage}&currentPage=${currentPage}&pennyStockType=${market}`;
  }

  const priceMatch = slug.match(/^stocks-under-(10|20|40|50|100|500|1000)-rs$/);

  if (priceMatch) {
    return `${apiUrl(UNICORN_V1_ORIGIN, "market-scans/stocks")}?perPage=${perPage}&currentPage=${currentPage}&maxPrice=${priceMatch[1]}&exchange=${market}`;
  }

  if (slug === "top-gainers" || slug === "top-losers") {
    const range = ["today", "week", "month"].includes(period)
      ? period
      : "today";
    const endpoint = slug === "top-gainers" ? "gainers" : "losers";
    return apiUrl(CMOTS_ORIGIN, `${endpoint}/${market}/${index}/${range}/${limit}`);
  }

  if (slug === "52-week-high-stocks") {
    return apiUrl(CMOTS_ORIGIN, `FiftyTwoWeekHigh/${market}/-/${limit}`);
  }

  if (slug === "52-week-low-stocks") {
    return apiUrl(CMOTS_ORIGIN, `FiftyTwoWeekLow/${market}/-/${limit}`);
  }

  return apiUrl(CMOTS_ORIGIN, `MostActiveToppers/${market}/${index}/value/${limit}`);
}

export async function getMarketMoverData(slug, exchange, period, options) {
  const url = getMarketMoverApi(slug, exchange, period, options);

  try {
    const result = await requestJson("screeners", url, { timeoutMs: options?.timeoutMs ?? 8000, share: true });
    if (result === null) return [];
    const rows = Array.isArray(result?.data)
      ? result.data
      : Array.isArray(result?.data?.dataList)
        ? result.data.dataList
        : [];
    const direction = {
      "52-week-high-stocks": "high",
      "52-week-low-stocks": "low",
    }[slug];
    if (!direction) return rows;

    const label = direction === "high" ? "52W High" : "52W Low";
    const market = normalizeExchange(exchange);
    const stocks = rows
      .map((row) => normalizeRange(row, direction, label, market))
      .filter(Boolean);
    return await fillRangeOpeningPrices(stocks, market, options?.timeoutMs);

  } catch {
    return [];
  }
}

async function fillRangeOpeningPrices(stocks, exchange, timeoutMs = 8000) {
  const byCompany = new Map();
  for (const stock of stocks) {
    if (stock.open > 0 || !stock.coCode || !stock.updatedAt) continue;

    const matches = byCompany.get(stock.coCode) ?? [];
    matches.push(stock);
    byCompany.set(stock.coCode, matches);
  }

  const pending = byCompany.entries();
  const deadline = Date.now() + timeoutMs;
  const workers = Array.from({ length: Math.min(12, byCompany.size) }, async () => {
    while (Date.now() < deadline) {
      const { value, done } = pending.next();
      if (done) return;

      const [coCode, matches] = value;
      const quote = await getStockQuote(coCode, exchange, {
        timeoutMs: Math.max(1, deadline - Date.now()),
      });
      const open = getNumber(quote, ["Open_Price", "open_Price"]);
      const quoteDate = getDateString(quote, ["Upd_Time"])?.slice(0, 10);
      if (!(open > 0) || !quoteDate) continue;

      for (const stock of matches) {
        if (stock.updatedAt.slice(0, 10) === quoteDate) stock.open = open;
      }
    }
  });

  await Promise.all(workers);
  return stocks;
}

export function getTopGainers({
  exchange = "nse",
  index,
  limit = 10,
  period = "today",
  ...options
} = {}) {
  return fetchCmotsRows(
    `gainers/${normalizeExchange(exchange)}/${normalizeIndex(index, exchange)}/${period}/${limit}`,
    { revalidate: screenersRevalidate, ...options },
  );
}

export function getTopLosers({
  exchange = "nse",
  index,
  limit = 10,
  period = "today",
  ...options
} = {}) {
  return fetchCmotsRows(
    `losers/${normalizeExchange(exchange)}/${normalizeIndex(index, exchange)}/${period}/${limit}`,
    { revalidate: screenersRevalidate, ...options },
  );
}

export function getMostActive({
  exchange = "nse",
  index,
  limit = 10,
  mode = "value",
  ...options
} = {}) {
  return fetchCmotsRows(
    `MostActiveToppers/${normalizeExchange(exchange)}/${normalizeIndex(index, exchange)}/${mode}/${limit}`,
    { revalidate: screenersRevalidate, ...options },
  );
}

export function get52WeekHigh({ exchange = "nse", limit = 10, ...options } = {}) {
  return fetchCmotsRows(`FiftyTwoWeekHigh/${normalizeExchange(exchange)}/-/${limit}`, {
    revalidate: screenersRevalidate,
    ...options,
  });
}

export function get52WeekLow({ exchange = "nse", limit = 10, ...options } = {}) {
  return fetchCmotsRows(`FiftyTwoWeekLow/${normalizeExchange(exchange)}/-/${limit}`, {
    revalidate: screenersRevalidate,
    ...options,
  });
}

export function getAllTimeHigh({
  exchange = "nse",
  limit = 10,
  range = "year",
  ...options
} = {}) {
  return fetchCmotsRows(`ALLHigh/${normalizeExchange(exchange)}/${range}/-/${limit}`, {
    revalidate: screenersRevalidate,
    ...options,
  });
}

export function getAllTimeLow({
  exchange = "nse",
  limit = 10,
  range = "year",
  ...options
} = {}) {
  return fetchCmotsRows(`ALLLow/${normalizeExchange(exchange)}/${range}/-/${limit}`, {
    revalidate: screenersRevalidate,
    ...options,
  });
}

export function getOnlyBuyers({ exchange = "NSE", limit = 10, ...options } = {}) {
  return fetchCmotsRows(`OnlyBuyersSellers/${normalizeExchange(exchange).toUpperCase()}/buyers/${limit}`, {
    revalidate: screenersRevalidate,
    ...options,
  });
}

export function getOnlySellers({ exchange = "NSE", limit = 10, ...options } = {}) {
  return fetchCmotsRows(`OnlyBuyersSellers/${normalizeExchange(exchange).toUpperCase()}/sellers/${limit}`, {
    revalidate: screenersRevalidate,
    ...options,
  });
}

export function getOutPerformers({
  exchange = "nse",
  index,
  limit = 10,
  period = "1month",
  ...options
} = {}) {
  return fetchCmotsRows(
    `OutUnderPerformers/${normalizeExchange(exchange)}/${normalizeIndex(index, exchange)}/out/${period}/${limit}`,
    { revalidate: screenersRevalidate, ...options },
  );
}

export function getUnderPerformers({
  exchange = "nse",
  index,
  limit = 10,
  period = "1month",
  ...options
} = {}) {
  return fetchCmotsRows(
    `OutUnderPerformers/${normalizeExchange(exchange)}/${normalizeIndex(index, exchange)}/under/${period}/${limit}`,
    { revalidate: screenersRevalidate, ...options },
  );
}

export function normalizeMover(row) {
  const name = getString(row, [
    "lname",
    "Lname",
    "co_name",
    "Co_Name",
    "CO_NAME",
    "CompLongName",
  ]);

  if (!name) {
    return null;
  }

  const price = getNumber(row, [
    "close_price",
    "Close_price",
    "Price",
    "price",
    "Close",
  ]);
  const change = getNumber(row, [
    "netchg",
    "NetChg",
    "net_chg",
    "diff",
    "Diff",
    "Change",
  ]);
  const directPreviousClose = getNumber(row, [
    "PrevClose",
    "prevClose",
    "prev_close",
    "prv_price",
    "NTPRICE",
  ]);

  return {
    name,
    symbol: getString(row, ["symbol", "Symbol"]),
    coCode: getString(row, ["co_code", "Co_Code", "CO_CODE", "coCode"]),
    price,
    change,

    percent: getNumber(row, [
      "perchg",
      "PerChg",
      "pChange",
      "PChange",
      "change",
      "ChangePercent",
    ]),

    open: getNumber(row, [
      "Open_Price",
      "DayOpen",
      "dayOpen",
      "open_price",
      "open",
      "Open",
    ]),

    high: getNumber(row, [
      "high_price",
      "DayHigh",
      "dayHigh",
      "High",
      "high",
    ]),

    low: getNumber(row, [
      "low_price",
      "DayLow",
      "dayLow",
      "Low",
      "low",
    ]),

    previousClose:
      directPreviousClose ??
      (price !== null && change !== null ? price - change : null),

    weekHigh: getNumber(row, [
      "N52HIGH",
      "B52HIGH",
      "52WeekHigh",
      "HI_52_WK",
      "high52",
    ]),

    weekLow: getNumber(row, [
      "N52LOW",
      "B52LOW",
      "52WeekLow",
      "LO_52_WK",
      "low52",
    ]),

    volume: getNumber(row, [
      "vol_traded",
      "Volume",
      "net_trdqty",
      "PrevVolume",
    ]),

    value: getNumber(row, [
      "val_traded",
      "TurnOver",
    ]),

    updatedAt: getDateString(row, [
      "Upd_Time",
      "upd_time",
    ]),
  };
}

export function normalizeRange(row, direction, label, exchange) {
  const name = getString(row, ["lname", "Lname", "co_name", "Co_Name", "CO_NAME"]);

  if (!name) {
    return null;
  }

  const highKeys =
    label === "Year High"
      ? ["BALLHIGH", "NALLHIGH", "B52HIGH", "N52HIGH"]
      : exchange ? [exchange === "bse" ? "B52HIGH" : "N52HIGH"] : ["B52HIGH", "N52HIGH", "BALLHIGH", "NALLHIGH"];
  const lowKeys =
    label === "Year Low"
      ? ["BALLLOW", "NALLLOW", "B52LOW", "N52LOW"]
      : exchange ? [exchange === "bse" ? "B52LOW" : "N52LOW"] : ["B52LOW", "N52LOW", "BALLLOW", "NALLLOW"];
  const price = getNumber(row, [
    "Price",
    "price",
    "Close",
    "close",
    "Close_Price",
    "close_price",
    "LTP",
    "ltp",
    "Last",
    "last",
    "CMP",
    exchange === "bse" ? "BTPRICE" : "NTPRICE",
  ]);
  const percent = getNumber(row, ["pChange", "perchg", "PChange"]);
  const directPreviousClose = getNumber(row, [
    ...(exchange ? [] : ["NTPRICE"]),
    "PrevClose",
    "prevClose",
    "prev_close",
    "prv_price",
  ]);
  const directPriceChange = getNumber(row, [
    "netchg",
    "NetChg",
    "net_chg",
    "diff",
    "Diff",
    "PriceDiff",
    "Pricediff",
  ]);
  let previousClose = directPreviousClose;
  if (exchange && previousClose === null && price !== null) {
    if (directPriceChange !== null) {
      previousClose = price - directPriceChange;
    } else if (percent !== null && percent > -100) {
      // The feed reports the current price and its percentage change.
      previousClose = price / (1 + percent / 100);
    }
  }

  return {
    name,
    scripCode: getString(row, ["Sc_Code", "sc_code"]),
    symbol: getString(row, ["symbol", "Symbol"]),
    coCode: getString(row, ["co_code", "Co_Code", "CO_CODE", "coCode"]),
    price,
    change: getNumber(row, ["pChange", "change", "perchg"]),
    percent,
    priceChange:
      directPriceChange ??
      (price !== null && previousClose !== null
        ? price - previousClose
        : null),
    open: getNumber(row, [
      "Open",
      "open",
      "Open_Price",
      "open_Price",
      "open_price",
      ...(exchange ? [] : ["NTPRICE"]),
    ]),
    previousClose,
    weekHigh: getNumber(row, highKeys),
    weekLow: getNumber(row, lowKeys),
    level: getNumber(row, direction === "high" ? highKeys : lowKeys),
    levelLabel: label,
    high: getNumber(row, ["High", "high"]),
    low: getNumber(row, ["Low", "low"]),
    volume: getNumber(row, ["Volume", "vol_traded"]),
    updatedAt: getDateString(row, [
      "Upd_Time",
      "upd_time",
      "B52HDATE",
      "N52HDATE",
      "B52LDATE",
      "N52LDATE",
    ]),
  };
}

export function normalizeBuyerSeller(row, side) {
  const name = getString(row, ["lname", "co_name", "Co_Name", "CO_NAME"]);

  if (!name) {
    return null;
  }

  return {
    name,
    symbol: getString(row, ["symbol", "Symbol"]),
    industry: getString(row, ["IND_S_NAME", "industry"]),
    price: getNumber(row, ["price", "Price"]),
    previousPrice: getNumber(row, ["prv_price", "PrevClose"]),
    change: getNumber(row, ["diff", "Diff"]),
    percent: getNumber(row, ["change", "perchg", "pChange"]),
    tradedQuantity: getNumber(row, ["net_trdqty"]),
    orderQuantity: getNumber(
      row,
      side === "buyers"
        ? ["bbuy_qty", "BBuy_Qty", "buy_qty"]
        : ["BSell_Qty", "bsell_qty", "sell_qty"],
    ),
  };
}

export function normalizePerformer(row) {
  const name = getString(row, ["Lname", "lname", "Co_Name", "co_name"]);

  if (!name) {
    return null;
  }

  return {
    name,
    symbol: getString(row, ["Symbol", "symbol"]),
    currentClose: getNumber(row, ["Close"]),
    comparisonClose: getNumber(row, ["Close1"]),
    difference: getNumber(row, ["Diff"]),
    percent: getNumber(row, ["PerChg", "perchg", "pChange"]),
    benchmarkPercent: getNumber(row, ["OPVAL"]),
    currentDate: getDateString(row, ["closedate"]),
    comparisonDate: getDateString(row, ["closedate1"]),
  };
}

function normalizeExchange(exchange) {
  return String(exchange || "nse").trim().toLowerCase() === "bse" ? "bse" : "nse";
}

function normalizeIndex(index, exchange) {
  if (index) {
    return String(index).trim().toLowerCase();
  }

  return normalizeExchange(exchange) === "bse" ? "bse_sensex" : "nifty";
}

function getString(row, keys) {
  for (const key of keys) {
    const value = row?.[key];

    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }

  return "";
}

function getDateString(row, keys) {
  const value = getString(row, keys);
  return value || null;
}

function getNumber(row, keys) {
  for (const key of keys) {
    const value = row?.[key];

    if (value !== undefined && value !== null && value !== "") {
      const numberValue = Number(value);

      if (Number.isFinite(numberValue)) {
        return numberValue;
      }
    }
  }

  return null;
}
