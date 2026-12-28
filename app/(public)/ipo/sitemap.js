import { siteUrl } from "../../../lib/routes";
import { shouldIndexSite } from "../../../lib/seo-env";
import {
  getIpoCompanyName,
  getIpoListing,
  getIpoSlug,
} from "../../../lib/services/ipo";

export const revalidate = 0;

export default async function sitemap() {
  if (!shouldIndexSite) return [];

  const results = await Promise.allSettled([
    getIpoListing("OpenIssues/-/-/200"),
    getIpoListing("forthcomingipo/-/-/200"),
    getIpoListing("ClosedIssues/-/-/250/-/-"),
  ]);
  const items = results.flatMap((result) =>
    result.status === "fulfilled" && Array.isArray(result.value)
      ? result.value
      : [],
  );
  const slugs = new Set(
    items
      .map((item) => getIpoCompanyName(item))
      .filter((companyName) => String(companyName).trim())
      .map((companyName) => getIpoSlug(companyName))
      .filter(Boolean),
  );

  return [...slugs].map((slug) => ({
    url: `${siteUrl}/ipo/${slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));
}
