const newsCategoryRedirects = require("./lib/news-categories.json");

const currentBranch =
  process.env.VERCEL_GIT_COMMIT_REF ||
  process.env.GIT_BRANCH ||
  process.env.BRANCH_NAME ||
  "";
const explicitSearchIndexing =
  process.env.SEARCH_INDEXING_ENABLED ||
  process.env.NEXT_PUBLIC_SEARCH_INDEXING_ENABLED ||
  "";
const shouldIndexSite = explicitSearchIndexing
  ? ["1", "true", "yes", "index"].includes(
    explicitSearchIndexing.trim().toLowerCase(),
  )
  : process.env.NODE_ENV === "production" &&
  currentBranch.trim().toLowerCase() === "production";

const nextConfig = {
  turbopack: {
    root: __dirname,
  },
  htmlLimitedBots: /.*/,
  // Prevent production builds from replacing assets used by a running dev server.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  trailingSlash: false,
  devIndicators: false,
  allowedDevOrigins: ["*"],
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  env: {
    NEXT_PUBLIC_DEPLOY_BRANCH: currentBranch,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "498168426369-77a59l62eqv36os7bvml6qcaa8ip3dln.apps.googleusercontent.com"
  },
  async redirects() {
    return [
      {
        source: "/:stockName-outlook-for-the-week",
        destination: "/weekly-outlook/:stockName",
        statusCode: 301,
      },
      ...[
        ["bank-nifty", "nifty-bank"],
        ["nifty-50", "nifty-50"],
        ["sensex", "bse-sensex"],
        ["nifty-it", "nifty-it"],
        ["nifty-private-bank", "nifty-private-bank"],
        ["nifty-metal", "nifty-metal"],
        ["nifty-smallcap-250", "nifty-smallcap-250"],
        ["nifty-pharma", "nifty-pharma"],
        ["nifty-psu-bank", "nifty-psu-bank"],
        ["nifty-midcap-150", "nifty-midcap-150"],
        ["nifty-smallcap-100", "nifty-smallcap-100"],
        ["nifty-midcap-100", "nifty-midcap-100"],
        ["nifty-auto", "nifty-auto"],
        ["nifty-next-50", "nifty-next-50"],
        ["nifty-fmcg", "nifty-fmcg"],
        ["nifty-financial-services", "nifty-financial-services"],
        ["nifty-commodities", "nifty-commodities"],
        ["bse-midcap", "bse-midcap"],
        ["nifty-realty", "nifty-realty"],
        ["bse-smallcap", "bse-smallcap"],
        ["bse-focused-it", "bse-focused-it"],
        ["nifty-500", "nifty-500"],
        ["nifty-media-index", "nifty-media-index"],
        ["nifty-midcap-50", "nifty-midcap-50"],
        ["nifty-total-market", "nifty-total-market"],
        ["nifty-100", "nifty-100"],
        ["bse-100", "bse-100"],
      ].map(([oldSlug, newSlug]) => ({
        source: `/share-price/today/${oldSlug}`,
        destination: `/indices/${newSlug}`,
        statusCode: 301,
      })),
      {
        source: "/news",
        destination: "/latest-news",
        statusCode: 301,
      },
      {
        source: "/news/:path*",
        destination: "/latest-news/:path*",
        statusCode: 301,
      },
      ...newsCategoryRedirects.flatMap(({ oldSlug, slug }) => [
        {
          source: `/${oldSlug}`,
          destination: `/latest-news/${slug}`,
          statusCode: 301,
        },
        {
          source: `/${oldSlug}/:articleSlug`,
          destination: `/latest-news/${slug}/:articleSlug`,
          statusCode: 301,
        },
        {
          source: `/category/${oldSlug}`,
          destination: `/latest-news/${slug}`,
          statusCode: 301,
        },
        {
          source: `/category/${oldSlug}/:articleSlug`,
          destination: `/latest-news/${slug}/:articleSlug`,
          statusCode: 301,
        },
      ]),
      {
        source: "/category/latest-news",
        destination: "/latest-news",
        statusCode: 301,
      },
      ...[
        "penny-stocks-list-in-india",
        "stocks-under-10-rs",
        "top-gainers",
        "top-losers",
        "52-week-high-stocks",
        "52-week-low-stocks",
        "most-active-stocks",
        "stocks-under-20-rs",
        "stocks-under-40-rs",
        "stocks-under-50-rs",
        "stocks-under-100-rs",
        "stocks-under-500-rs",
        "stocks-under-1000-rs",
      ].map((slug) => ({
        source: `/${slug}`,
        destination: `/screener/${slug}`,
        statusCode: 301,
      })),
      {
        source: "/:stockName-share-price",
        destination: "/share-price/:stockName",
        statusCode: 301,
      },
      {
        source: "/shareprice",
        destination: "/share-price",
        statusCode: 301,
      },
      {
        source: "/ipo/upcomming",
        destination: "/ipo/upcoming",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store, no-cache, must-revalidate",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-Robots-Tag",
            value: shouldIndexSite ? "index, follow" : "noindex, nofollow",
          },
        ],
      },

      ...(process.env.NODE_ENV === "production"
        ? [
          {
            source: "/:path*",
            headers: [
              {
                key: "Strict-Transport-Security",
                value: "max-age=31536000",
              },
            ],
          },
        ]
        : []),
    ];
  },
};

module.exports = nextConfig;
