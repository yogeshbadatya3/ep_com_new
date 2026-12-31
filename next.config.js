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

      // Production only: in dev the chunk names (e.g. app/layout.js) never
      // change, so an immutable header makes the browser keep stale code.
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
            {
              source: "/_next/static/:path*",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },
          ]
        : []),

      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000",
          },
        ],
      },

      {
        source: "/favicon.ico",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400",
          },
        ],
      },

      {
        source: "/api/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, no-cache, must-revalidate",
          },
        ],
      },

      {
        source:
          "/(giftnifty|sgxnifty|ipo|indices|share-price|screener|markets|nifty|sensex|gold|crude|currency)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=60, stale-while-revalidate=300",
          },
        ],
      },

      {
        source: "/(news|blog|articles)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=300, stale-while-revalidate=3600",
          },
        ],
      },

      {
        source: "/(premium|account|dashboard|login|register|profile)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store",
          },
        ],
      },

      {
        source: "/",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, no-cache, must-revalidate",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
