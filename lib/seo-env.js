export const isProduction = process.env.NODE_ENV === "production";

const productionBranchName = "production";
const currentBranch =
  process.env.NEXT_PUBLIC_DEPLOY_BRANCH ||
  process.env.VERCEL_GIT_COMMIT_REF ||
  process.env.GIT_BRANCH ||
  process.env.BRANCH_NAME ||
  "";

const explicitSearchIndexing =
  process.env.SEARCH_INDEXING_ENABLED ||
  process.env.NEXT_PUBLIC_SEARCH_INDEXING_ENABLED ||
  "";

export const isProductionBranch =
  currentBranch.trim().toLowerCase() === productionBranchName;

export const shouldIndexSite = explicitSearchIndexing
  ? ["1", "true", "yes", "index"].includes(
      explicitSearchIndexing.trim().toLowerCase(),
    )
  : isProduction && isProductionBranch;

export function getRobots({ noIndex = false, noFollow = false } = {}) {
  const shouldIndex = shouldIndexSite && !noIndex;
  const shouldFollow = shouldIndexSite && !noFollow;

  return {
    index: shouldIndex,
    follow: shouldFollow,
    googleBot: {
      index: shouldIndex,
      follow: shouldFollow,
      "max-image-preview": shouldIndex ? "large" : "none",
      "max-snippet": shouldIndex ? -1 : 0,
      "max-video-preview": shouldIndex ? -1 : 0
    }
  };
}
