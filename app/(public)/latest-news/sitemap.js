import { getNewsSitemapEntries } from "../../../lib/sitemap-news";

export const revalidate = 0;

export default async function sitemap() {
  return getNewsSitemapEntries();
}
