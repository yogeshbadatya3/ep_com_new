"use server";

import { getHistoricalDataSlug, getMarketStocks } from "./stocks";
import { getMostActive, normalizeMarketScan } from "./screeners";

export async function searchHeaderStocks(query) {
  const search = String(query || "").trim();

  if (search.length < 2) return [];

  const response = await getMarketStocks({
    search,
    perPage: 10,
    currentPage: 1,
    timeoutMs: 8000,
  });
  const rows = Array.isArray(response?.data) ? response.data : [];

  return rows.slice(0, 10).map((item, index) => {
    const name = item?.coName || item?.symbol || "";
    const symbol = item?.symbol || "";
    const coCode = item?.coCode || "";
    const slug = getHistoricalDataSlug(name);

    return {
      id: coCode ? `${coCode}-${symbol}` : `${slug}-${index}`,
      name,
      symbol,
      coCode,
      slug,
      href: symbol ? `/share-price/${symbol.toLowerCase()}` : "/screener",
    };
  });
}

export async function getHeaderMostActiveStocks() {
  const rows = await getMostActive({
    exchange: "nse",
    index: "nifty",
    limit: 3,
    mode: "value",
    timeoutMs: 8000,
  });

  return rows
    .map((row, index) => {
      const stock = normalizeMarketScan(row);
      if (!stock?.symbol) return null;

      return {
        id: `active-${stock.id || index}`,
        name: stock.name,
        symbol: stock.symbol,
        coCode: stock.coCode,
        changePercent: stock.percent,
        href: `/share-price/${stock.symbol.toLowerCase()}`,
      };
    })
    .filter(Boolean)
    .slice(0, 5);
}
