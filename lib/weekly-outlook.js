import "server-only";

import {
  getCompanyBySlug,
  getStockMarketPrediction,
} from "./services/stocks";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

// export const WEEKLY_OUTLOOK_STOCKS = {
//   "state-bank-of-india": {
//     symbol: "SBIN",
//     name: "State Bank of India",
//     coCode: "1375",
//     exchange: "nse",
//     isin: "INE062A01020",
//   },
//   sbin: {
//     symbol: "SBIN",
//     name: "State Bank of India",
//     coCode: "1375",
//     exchange: "nse",
//     isin: "INE062A01020",
//   },
// };

function dateOnly(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day));
}

function addDays(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function key(date) {
  return date.toISOString().slice(0, 10);
}

export function getWeeklyOutlookWeek(now = new Date()) {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const today = dateOnly(ist.getUTCFullYear(), ist.getUTCMonth() + 1, ist.getUTCDate());
  const weekday = ist.getUTCDay();
  const monday = addDays(today, -(weekday === 0 ? 6 : weekday - 1));
  const afterFridayCutoff = weekday === 5 && (ist.getUTCHours() * 60 + ist.getUTCMinutes()) > 930;
  const useNextWeek = weekday === 0 || weekday === 6 || afterFridayCutoff;
  const articleMonday = useNextWeek ? addDays(monday, 7) : monday;
  const articleFriday = addDays(articleMonday, 4);

  return {
    articleMonday,
    articleFriday,
    calculationMonday: addDays(articleMonday, -7),
    calculationFriday: addDays(articleFriday, -7),
  };
}

function number(row, ...fields) {
  for (const field of fields) {
    const value = Number(row?.[field]);
    if (Number.isFinite(value)) return value;
  }
  return NaN;
}

function weeklyOhlc(rows, monday, friday) {
  const start = key(monday);
  const end = key(friday);
  const weekRows = rows
    .filter((row) => {
      const date = String(row?.date ?? row?.upd_Date ?? row?.Upd_Date ?? "").slice(0, 10);
      return date >= start && date <= end;
    })
    .sort((a, b) => {
      const aDate = String(a?.date ?? a?.upd_Date ?? a?.Upd_Date ?? "");
      const bDate = String(b?.date ?? b?.upd_Date ?? b?.Upd_Date ?? "");
      return aDate.localeCompare(bDate);
    });

  if (!weekRows.length) return null;

  const validRows = weekRows.filter((row) =>
    [number(row, "Open", "open"), number(row, "High", "high"), number(row, "Low", "low"), number(row, "price", "Close", "close")]
      .every(Number.isFinite),
  );
  if (!validRows.length) return null;

  const open = number(validRows[0], "Open", "open");
  const high = Math.max(...validRows.map((row) => number(row, "High", "high")));
  const low = Math.min(...validRows.map((row) => number(row, "Low", "low")));
  const close = number(validRows[validRows.length - 1], "price", "Close", "close");

  return { open, high, low, close, range: high - low };
}

function zoneChartRows(rows) {
  const normalizedRows = (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const dateValue =
        row?.upd_Date ?? row?.Upd_Date ?? row?.date ?? row?.Date;
      const price = number(row, "price", "Price", "close", "Close");

      return {
        date: dateValue,
        dateValue,
        price,
        open: number(row, "Open", "open"),
        high: number(row, "High", "high"),
        low: number(row, "Low", "low"),
        reversalPoint: number(row, "reversalPoint"),
        supTrendType: row?.supTrendType,
      };
    })
    .filter((row) => row.dateValue && Number.isFinite(row.price))
    .sort((a, b) => new Date(b.dateValue) - new Date(a.dateValue));

  return normalizedRows.map((row, index) => {
    const previous = normalizedRows[index + 1];
    const changePercent =
      previous?.price && previous.price !== 0
        ? ((row.price - previous.price) / previous.price) * 100
        : 0;

    return { ...row, changePercent };
  });
}

function levels({ high, low, close }) {
  const pivot = (high + low + close) / 3;
  const range = high - low;
  return {
    pivot,
    resistance1: 2 * pivot - low,
    resistance2: pivot + range,
    resistance3: high + 2 * (pivot - low),
    support1: 2 * pivot - high,
    support2: pivot - range,
    support3: low - 2 * (high - pivot),
  };
}

export function formatOutlookNumber(value) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2, useGrouping: false }).format(value);
}

export function formatOutlookDate(date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export async function getWeeklyOutlook(slug, now = new Date()) {
  const stock = await resolveWeeklyOutlookStock(slug);
  return getWeeklyOutlookForStock(stock, now);
}

export function getWeeklyOutlookStock(slug) {
  return resolveWeeklyOutlookStock(slug);
}

export async function getWeeklyOutlookForStock(stock, now = new Date()) {
  if (!stock) return null;

  const week = getWeeklyOutlookWeek(now);
  let rows = [];

  try {
    const prediction = await getStockMarketPrediction(stock.coCode, {
      timeoutMs: 8000,
    });
    rows = Array.isArray(prediction?.graphData)
      ? prediction.graphData.map((row) => ({
          ...row,
          reversalPoint: prediction.reversalPoint,
        }))
      : [];
  } catch {
    // The page remains available with a clear unavailable state when predictions are unavailable.
  }

  const ohlc = weeklyOhlc(rows, week.calculationMonday, week.calculationFriday);

  return {
    stock,
    week,
    ohlc,
    levels: ohlc ? levels(ohlc) : null,
    chartRows: zoneChartRows(rows),
  };
}

async function resolveWeeklyOutlookStock(slug) {
  // const normalizedSlug = String(slug || "").trim().toLowerCase();

  // if (!normalizedSlug) return null;

  // const configuredStock = WEEKLY_OUTLOOK_STOCKS[normalizedSlug];
  // if (configuredStock) {
  //   return { ...configuredStock, slug: normalizedSlug };
  // }

  // let company = null;
  const normalizedSlug = String(slug || "").trim().toLowerCase();

  if (!normalizedSlug) return null;

  let company = null;
  try {
    company = await getCompanyBySlug(normalizedSlug, { timeoutMs: 8000 });
  } catch {
    return null;
  }

  const symbol = String(
    company?.Symbol ?? company?.symbol ?? company?.SYMBOL ?? "",
  ).trim();
  const bseCode = String(
    company?.BSECode ??
    company?.bseCode ??
    company?.Sc_Code ??
    company?.sc_code ??
    company?.SC_CODE ??
    "",
  ).trim();
  const coCode = String(
    company?.co_code ??
    company?.coCode ??
    company?.Co_Code ??
    company?.CO_CODE ??
    company?.CoCode ??
    company?.sc_code ??
    company?.Sc_Code ??
    "",
  ).trim();
  const displaySymbol = symbol || bseCode;

  if (!displaySymbol || !coCode) return null;

  // const isBseCode = /^\d+$/.test(symbol || bseCode);

  const companyName =
    company?.CompLongName ??
    company?.CompLname ??
    company?.lname ??
    company?.LNAME ??
    company?.Lname ??
    company?.co_name ??
    company?.Co_Name ??
    displaySymbol.toUpperCase();

  return {
    slug: normalizedSlug,
    symbol: displaySymbol.toUpperCase(),
    name: companyName,
    // displayName: isBseCode ? companyName : displaySymbol.toUpperCase(),
    displayName: symbol ? symbol.toUpperCase() : companyName,
    coCode,
    exchange: String(
      company?.exchange ?? company?.Exchange ?? "nse",
    ).toLowerCase(),
    isin:
      company?.ISIN ??
      company?.Isin ??
      company?.isin ??
      company?.ISIN_Code ??
      "",
  };
}
