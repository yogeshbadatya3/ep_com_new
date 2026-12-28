import { getStockSlug, siteUrl } from "./routes";
import { getMarketStocks } from "./services/stocks";
import { shouldIndexSite } from "./seo-env";

const PAGE_SIZE = 500;
const MAX_PAGE = 1000;
const PAGE_BATCH_SIZE = 4;

export async function getStockSitemapEntries(pathPrefix) {
  if (!shouldIndexSite) return [];

  const firstPage = await getMarketStocks({
    perPage: PAGE_SIZE,
    currentPage: 1,
    timeoutMs: 15000,
  });
  if (firstPage.error) {
    throw new Error("Could not load the first stock sitemap page.");
  }

  const reportedTotalPages = Number(firstPage.meta?.totalPages);
  const pageCount = Math.min(
    Math.max(Number.isFinite(reportedTotalPages) ? reportedTotalPages : 1, 1),
    MAX_PAGE,
  );
  const pages = [firstPage];

  for (let start = 2; start <= pageCount; start += PAGE_BATCH_SIZE) {
    const pageNumbers = Array.from(
      { length: Math.min(PAGE_BATCH_SIZE, pageCount - start + 1) },
      (_, index) => start + index,
    );
    const batch = await Promise.all(
      pageNumbers.map(async (currentPage) => {
        const options = {
          perPage: PAGE_SIZE,
          currentPage,
          timeoutMs: 15000,
        };
        const result = await getMarketStocks(options);
        if (!result.error) return result;

        const retry = await getMarketStocks(options);
        if (retry.error) {
          throw new Error(`Could not load stock sitemap page ${currentPage}.`);
        }
        return retry;
      }),
    );
    pages.push(...batch);
  }

  const slugs = new Set();
  for (const page of pages) {
    for (const stock of Array.isArray(page.data) ? page.data : []) {
      const symbol = stock?.symbol ?? stock?.Symbol ?? stock?.SYMBOL;
      const coCode =
        stock?.coCode ?? stock?.CoCode ?? stock?.Co_Code ?? stock?.co_code;
      if (!String(coCode ?? "").trim()) continue;

      const slug = getStockSlug(symbol);
      if (slug) slugs.add(slug);
    }
  }

  return [...slugs].map((slug) => ({
    url: `${siteUrl}${pathPrefix}/${slug}`,
    changeFrequency: "daily",
    priority: 0.7,
  }));
}
