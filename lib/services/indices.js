import "server-only";

import { fetchCmotsRows } from "./clients/cmots-client";
import { fetchEpJson } from "./clients/ep-origin-client";

export const indicesRevalidate = 60;
const INDEX_CHART_MAX_DAYS = 1260;

export async function getExploreIndices(options = {}) {
  const payload = await fetchEpJson("/explore/indices", {
    revalidate: indicesRevalidate,
    timeoutMs: 8000,
    ...options,
  });

  const rows = payload?.data?.dataList;

  return Array.isArray(rows) ? rows.map(normalizeExploreIndex).filter(Boolean) : [];
}


export async function getIndianIndices(options = {}) {
  const rows = await fetchCmotsRows("indices", {
    revalidate: indicesRevalidate,
    ...options,
  });

  return rows.map(normalizeIndex).filter(Boolean);
}

export function normalizeExploreIndex(row) {
  const name = getString(row, ["aliasname", "lname"]);

  if (!name) return null;

  return {
    id: row?.id ?? `${row?.exchange || "index"}-${row?.indexCode || name}`,
    name,
    exchange: getString(row, ["exchange"]).toUpperCase(),
    last: getNumber(row, ["last"]),
    change: getNumber(row, ["priceDiff"]),
    percent: getNumber(row, ["change"]),
    high: getNumber(row, ["high"]),
    low: getNumber(row, ["low"]),
    open: getNumber(row, ["open"]),
    previousClose: getNumber(row, ["prevClose"]),
    updatedAt: getDateString(row, ["updTime", "updatedAt"]),
    indexCode: getString(row, ["indexCode"]),
    coCode: getString(row, ["coCode"]),
  };
}

export function getWorldIndices(options) {
  return fetchCmotsRows("WorldIndices", {
    revalidate: indicesRevalidate,
    ...options,
  });
}

export function getAdvanceDecline(exchange = "NSE", options) {
  return fetchCmotsRows(`AdvancesDeclines/${normalizeExchange(exchange).toUpperCase()}`, {
    revalidate: indicesRevalidate,
    ...options,
  });
}

export function getIndexMarketWatch(exchange = "bse", limit = 10, options) {
  return fetchCmotsRows(`IndexMarketWatch/${normalizeExchange(exchange)}/${limit}`, {
    revalidate: indicesRevalidate,
    ...options,
  });
}

export async function getIndexChartData({
  coCode,
  days,
  exchange,
  intraday = false,
  revalidate = indicesRevalidate,
  timeoutMs = 8000,
}) {
  const numericDays = Math.min(
    INDEX_CHART_MAX_DAYS,
    Math.max(1, Number.parseInt(days, 10) || 30),
  );
  const normalizedExchange = normalizeExchange(exchange || "nse");
  const normalizedCoCode = String(coCode || "").trim();

  if (!normalizedCoCode) {
    return [];
  }

  const rows = await fetchCmotsRows(
    // `PricechartData/h/${encodeURIComponent(normalizedCoCode)}/${encodeURIComponent(normalizedExchange)}/D/${numericDays}`,
    `PricechartData/${intraday ? "i" : "h"}/${encodeURIComponent(normalizedCoCode)}/${encodeURIComponent(normalizedExchange)}/D/${numericDays}`,
    {
      revalidate,
      timeoutMs,
    },
  );

  return rows.map(normalizeIndexChartPoint).filter(Boolean);
}

export function normalizeIndex(row) {
  const name = getString(row, [
    "aliasname",
    "lname",
    "IndexName",
    "IndexLongName",
    "symbol",
  ]);

  if (!name) {
    return null;
  }

  return {
    name,
    exchange: getString(row, ["exchange", "Exchange", "EXCHANGE"]),
    coCode: getString(row, ["coCode", "co_code", "CO_CODE", "Co_Code"]),
    indexCode: getString(row, ["indexCode", "IndexCode", "indexcode"]),
    last: getNumber(row, ["last", "Last", "close", "Close"]),
    open: getNumber(row, ["open", "Open"]),
    high: getNumber(row, ["high", "High"]),
    low: getNumber(row, ["low", "Low"]),
    previousClose: getNumber(row, [
      "prevClose",
      "Prev_Close",
      "PrevClose",
      "prev_close",
    ]),
    change: getNumber(row, ["priceDiff", "PriceDiff", "diff", "Chg"]),
    percent: getNumber(row, [
      "change",
      "Change",
      "PChg",
      "perchg",
      "chng",
    ]),
    updatedAt: getDateString(row, [
      "updTime",
      "upd_time",
      "Upd_Time",
      "updatedAt",
      "date",
    ]),
  };
}

export function normalizeBreadth(row) {
  const name = getString(row, ["IndexName", "IndexLongName", "GROUP", "symbol"]);

  if (!name) {
    return null;
  }

  const advances = getNumber(row, ["ADV"]) ?? 0;
  const declines = getNumber(row, ["DEC"]) ?? 0;
  const unchanged = getNumber(row, ["NOC"]) ?? 0;
  const total = advances + declines + unchanged;

  return {
    name,
    exchange: getString(row, ["EXCHANGE"]),
    advances,
    declines,
    unchanged,
    total,
    advanceRatio: total > 0 ? (advances / total) * 100 : 0,
    declineRatio: total > 0 ? (declines / total) * 100 : 0,
    volumeAdvances: getNumber(row, ["VOLADV"]),
    volumeDeclines: getNumber(row, ["VOLDEC"]),
  };
}

export function normalizeWorldIndex(row) {
  const name = getString(row, ["indexname", "IndexName", "name"]);

  if (!name) {
    return null;
  }

  return {
    name,
    country: getString(row, ["Country", "country"]),
    last: getNumber(row, ["close", "Close", "Last"]),
    change: getNumber(row, ["Chg", "change", "PriceDiff"]),
    percent: getNumber(row, ["PChg", "Change", "perchg"]),
    previousClose: getNumber(row, ["PrevClose", "Prev_Close"]),
    updatedAt: getDateString(row, ["date", "upd_time", "Upd_Time"]),
  };
}

export function normalizeIndexChartPoint(row) {
  const date = getDateString(row, ["upd_Date", "date", "Date"]);
  const price = getNumber(row, ["price", "Price", "Close", "close"]);

  if (!date || price === null) {
    return null;
  }

  return {
    date,
    price,
    volume: getNumber(row, ["volume", "Volume"]),
    open: getNumber(row, ["Open", "open"]),
    high: getNumber(row, ["High", "high"]),
    low: getNumber(row, ["Low", "low"]),
  };
}

export function summarizeBreadth(rows, exchange) {
  const totals = rows.reduce(
    (summary, row) => ({
      advances: summary.advances + row.advances,
      declines: summary.declines + row.declines,
      unchanged: summary.unchanged + row.unchanged,
    }),
    { advances: 0, declines: 0, unchanged: 0 },
  );
  const total = totals.advances + totals.declines + totals.unchanged;

  return {
    exchange,
    ...totals,
    total,
    advanceRatio: total > 0 ? (totals.advances / total) * 100 : 0,
    declineRatio: total > 0 ? (totals.declines / total) * 100 : 0,
  };
}

export function selectMajorIndices(indices) {
  const specs = [
    { label: "NIFTY", exactTerms: ["nifty 50"], terms: ["nifty 50", "nifty"] },
    {
      label: "SENSEX",
      exactTerms: ["bse sensex", "sensex"],
      terms: ["bse sensex", "sensex"],
    },
    {
      label: "BANKNIFTY",
      exactTerms: ["nifty bank", "bank nifty"],
      terms: ["nifty bank", "bank nifty"],
    },
    {
      label: "FINNIFTY",
      exactTerms: ["nifty financial services"],
      terms: ["nifty fin", "fin nifty"],
    },
    {
      label: "MIDCPNIFTY",
      exactTerms: ["nifty midcap select"],
      terms: ["nifty midcap select", "nifty midcap"],
    },
    { label: "INDIA VIX", exactTerms: ["india vix"], terms: ["india vix", "vix"] },
  ];

  const selected = [];

  specs.forEach((spec) => {
    const match = findByOrderedTerms(indices, spec.terms, spec.exactTerms);

    if (match && !selected.some((index) => index.name === match.name)) {
      selected.push({ ...match, displayName: spec.label });
    }
  });

  return selected.length >= 4 ? selected : indices.slice(0, 6);
}

function findByOrderedTerms(indices, terms, exactTerms = []) {
  for (const term of exactTerms) {
    const match = indices.find((index) => normalizeSearch(index.name) === term);

    if (match) {
      return match;
    }
  }

  for (const term of terms) {
    const match = indices.find((index) => normalizeSearch(index.name).includes(term));

    if (match) {
      return match;
    }
  }

  return null;
}

function normalizeExchange(exchange) {
  return String(exchange || "nse").trim().toLowerCase() === "bse" ? "bse" : "nse";
}

function normalizeSearch(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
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

export async function getIndexConstituents({
  coCode,
  currentPage = 1,
  perPage = 25,
  ...options
} = {}) {
  const normalizedCoCode = String(coCode || "").trim();
  const resolvedPerPage = Math.min(Math.max(Number(perPage) || 25, 1), 100);
  const requestedPage = Math.max(Number(currentPage) || 1, 1);

  if (!normalizedCoCode) {
    return {
      rows: [],
      meta: {
        totalRecords: 0,
        totalPages: 0,
        currentPage: requestedPage,
        perPage: resolvedPerPage,
      },
    };
  }

  const payload = await fetchEpJson("market-scans/sector-analysis/stocks", {
    params: {
      perPage: resolvedPerPage,
      currentPage: requestedPage,
      coCode: normalizedCoCode,
    },
    timeoutMs: 8000,
    ...options,
  });
  const data = payload?.data?.dataList ?? payload?.dataList;
  const rows = Array.isArray(data)
    ? data.map(normalizeIndexConstituent).filter(Boolean)
    : [];
  const apiMeta = payload?.data?.meta ?? payload?.meta ?? {};
  const totalRecords = Number(apiMeta.totalRecords) || rows.length;
  const actualPerPage = Number(apiMeta.perPage) || resolvedPerPage;
  const totalPages =
    Number(apiMeta.totalPages) ||
    (totalRecords ? Math.ceil(totalRecords / actualPerPage) : 0);
  const resolvedPage = Number(apiMeta.currentPage) || requestedPage;

  return {
    rows,
    allRows: rows,
    meta: {
      totalRecords,
      totalPages,
      currentPage: resolvedPage,
      perPage: actualPerPage,
    },
  };
}

export function normalizeIndexConstituent(row) {
  const name = getString(row, [
    "coName",
    "CoName",
    "CompanyLongName",
    "CompanyShortName",
  ]);

  if (!name) {
    return null;
  }

  const symbol = getString(row, ["symbol", "Symbol", "NSESymbol"]);
  const nseSymbol = getString(row, ["NSESymbol"]) || symbol;
  const bseCode = getString(row, ["BSECode", "scCode"]);
  const price = getNumber(row, [
    "price",
    "Price",
    "last",
    "Last",
    "LTP",
    "ltp",
    "CMP",
    "Close",
    "close",
    "Close_Price",
    "close_price",
    "NTPRICE",
    "BTPRICE",
  ]);
  const change = getNumber(row, ["diff", "Diff", "change", "Change"]);
  const percent = getNumber(row, ["chng", "Chng", "percent", "Percent"]);
  const high52 = getNumber(row, ["high52", "High52", "high_52"]);
  const low52 = getNumber(row, ["low52", "Low52", "low_52"]);
  const marketCap = getNumber(row, ["mCap", "MCap", "marketCap", "MarketCap"]);
  const sector = getString(row, ["SectorName", "sectorName", "Sector"]);
  const updatedAt = getDateString(row, ["updateTime", "UpdateTime", "updatedAt"]);
  const hasMarketData = [
    price,
    change,
    percent,
    high52,
    low52,
    marketCap,
  ].some((value) => value !== null);

  return {
    id: row?.id ?? row?.CMOTSCode ?? row?.coCode ?? nseSymbol ?? bseCode ?? name,
    coCode: getString(row, ["coCode", "CMOTSCode"]),
    name,
    shortName: getString(row, ["CompanyShortName", "coName"]) || name,
    symbol: symbol || nseSymbol || bseCode || "",
    nseSymbol,
    bseCode,
    isin: getString(row, ["isin", "ISIN"]),
    sector,
    price,
    change,
    percent,
    high52,
    low52,
    marketCap,
    weightage: getNumber(row, ["weightage", "Weightage"]),
    updatedAt,
    exchange: getString(row, ["exchange", "Exchange"]),
    marketData: hasMarketData ? row : null,
  };
}
