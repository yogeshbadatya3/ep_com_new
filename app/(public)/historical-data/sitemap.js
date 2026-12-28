import { getStockSitemapEntries } from "../../../lib/sitemap-stocks";

export const revalidate = 0;

export default async function sitemap() {
  return getStockSitemapEntries("/historical-data");
}
