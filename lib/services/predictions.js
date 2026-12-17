import "server-only";

import { fetchEpJson } from "./clients/ep-origin-client";

const TRACKED_INDICES = [
  { symbol: "SENSEX", coCode: "20558" },
  { symbol: "NIFTY", coCode: "20559" },
  { symbol: "BANKNIFTY", coCode: "26753" },
  { symbol: "FINNIFTY", coCode: "41384" },
];

export async function getMarketPredictions(
  options,
  { symbols = TRACKED_INDICES.map(({ symbol }) => symbol) } = {},
) {
  const details = await Promise.all(
    TRACKED_INDICES.filter(({ symbol }) => symbols.includes(symbol)).map(async ({ symbol, coCode }) => {
      const detail = await getMarketPredictionById(coCode, options);

      if (!detail) {
        return null;
      }

      return {
        ...detail,
        symbol: String(detail.symbol ?? symbol).toUpperCase(),
        coCode: detail.coCode ?? coCode,
      };
    }),
  );

  return details.filter(Boolean);
}

export async function getMarketPredictionById(id, options) {
  return fetchMarketPredictionData(`market-predictions/${id}`, options);
}

export async function fetchMarketPredictionData(path, options = {}) {
  const json = await fetchEpJson(path, options);

  if (Array.isArray(json)) {
    return json;
  }

  return json?.data ?? json;
}

export function marketPredictionCacheHeaders() {
  return {
    "Cache-Control": "no-store",
  };
}
