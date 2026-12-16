import "server-only";

import { getMarketScanSectors, getMarketStocks } from "../services/stocks";

const HOME_WEEKLY_SECTORS_LIMIT = 12;
const HOME_WEEKLY_STOCKS_PER_SECTOR = 5;
const HOME_WEEKLY_TIMEOUT_MS = 8000;

export async function getWeeklyOutlookSectors({
  sectorsLimit = HOME_WEEKLY_SECTORS_LIMIT,
  stocksPerSector = HOME_WEEKLY_STOCKS_PER_SECTOR,
  timeoutMs = HOME_WEEKLY_TIMEOUT_MS,
  revalidate = 0,
} = {}) {
  const sectors = await getMarketScanSectors({
    perPage: sectorsLimit,
    currentPage: 1,
    timeoutMs,
    revalidate,
  });

  if (!Array.isArray(sectors) || sectors.length === 0) return [];

  const sectorsWithStocks = await Promise.all(
    sectors.slice(0, sectorsLimit).map(async (sector) => {
      const sectorCode =
        sector.sectorCode ?? sector.SectorCode ?? sector.code ?? sector.id;
      const sectorName =
        sector.sectorName ?? sector.SectorName ?? sector.name ?? "Sector";

      const { data: stocks } = await getMarketStocks({
        sectorCode,
        perPage: stocksPerSector,
        currentPage: 1,
        timeoutMs,
        revalidate,
      }).catch(() => ({ data: [] }));

      return {
        sector: sectorName,
        sectorCode,
        stocks: (stocks ?? []).slice(0, stocksPerSector),
      };
    }),
  );

  return sectorsWithStocks.filter((sector) => sector.stocks.length > 0);
}
