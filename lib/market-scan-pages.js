// Screener pages for the Market Today scans, served at /screener/[slug].
// Pages in the same group share one tab row, like the screener pages.
export const scanDurations = [
  ["1month", "1M"],
  ["3months", "3M"],
  ["6months", "6M"],
  ["1year", "1Y"],
  ["2years", "2Y"],
  ["3years", "3Y"],
];

const scanTitles = {
  "Upper Circuit": "Upper Circuit Stocks Today: NSE & BSE List and Data",
  "Lower Circuit": "Lower Circuit Stocks Today: NSE & BSE List and Data",
  "Out Performers": "Out Performers Today: NSE & BSE Stocks and Market Trends",
  "Under Performers": "Under Performers Today: NSE & BSE Stocks and Market Trends",
  Bullish: "Bullish Stocks Today: NSE & BSE Signals and Trends",
  Bearish: "Bearish Stocks Today: NSE & BSE Signals and Trends",
  "Up Trend": "Up Trend Stocks Today: NSE & BSE Signals and Trends",
  "Down Trend": "Down Trend Stocks Today: NSE & BSE Signals and Trends",
  "Near 52 Week High": "Near 52-Week High Stocks: NSE & BSE Market Screener",
  "Near 52 Week Low": "Near 52-Week Low Stocks: NSE & BSE Market Screener",
  "Top Fundamental Rating": "Top Fundamental Rating Stocks: NSE & BSE Today and Scores",
  "Top Technical Rating": "Top Technical Rating Stocks: NSE & BSE Today and Scores",
  "Gap Up": "Gap Up Stocks Today: NSE & BSE Screener and Data to Watch",
  "Gap Down": "Gap Down Stocks Today: NSE & BSE Screener and Data",
};

function page(group, tab, heading, scan, params, extra = {}) {
  return {
    group,
    tab,
    heading,
    title: `${heading} Stocks Today`,
    description: `Track NSE ${heading.toLowerCase()} stocks today with price, change, day range and 52-week range data.`,
    metaTitle: scanTitles[heading],
    metaDescription: `Compare NSE and BSE ${heading.toLowerCase()} stocks using current prices, daily changes and market trends.`,
    keywords: [
      `${heading.toLowerCase()} stocks`,
      `${heading.toLowerCase()} stocks today`,
      `NSE ${heading.toLowerCase()} stocks`,
    ],
    scan,
    params,
    ...extra,
  };
}

export const marketScanPages = {
  "upper-circuit": page("movers", "Upper Circuit", "Upper Circuit", "circuit", { performersType: "upper" }),
  "lower-circuit": page("movers", "Lower Circuit", "Lower Circuit", "circuit", { performersType: "lower" }),
  "out-performers": page("movers", "Out Performers", "Out Performers", "performance", { performersType: "out" }, { withDuration: true }),
  "under-performers": page("movers", "Under Performers", "Under Performers", "performance", { performersType: "under" }, { withDuration: true }),
  "bullish-stocks": page("signals", "Bullish", "Bullish", "morning", { type: "bullish" }, { locked: true }),
  "bearish-stocks": page("signals", "Bearish", "Bearish", "morning", { type: "bearish" }, { locked: true }),
  "up-trend-stocks": page("signals", "Up Trend", "Up Trend", "trend", { upDownTrendType: "up_trend" }, { locked: true }),
  "down-trend-stocks": page("signals", "Down Trend", "Down Trend", "trend", { upDownTrendType: "down_trend" }, { locked: true }),
  "near-52-week-high": page("signals", "Near 52W High", "Near 52 Week High", "near52", { hLType: "high" }, { locked: true }),
  "near-52-week-low": page("signals", "Near 52W Low", "Near 52 Week Low", "near52", { hLType: "low" }, { locked: true }),
  "top-technical-rating": page("ratings", "Technical", "Top Technical Rating", "technical", { indexId: 41356 }, { locked: true }),
  "top-fundamental-rating": page("ratings", "Fundamental", "Top Fundamental Rating", "fundamental", { indexId: 41356 }, { locked: true }),
  "gap-up-stocks": page("ratings", "Gap Up", "Gap Up", "gap", { gapType: "gapUp", gapStatus: "unfilled" }, { locked: true }),
  "gap-down-stocks": page("ratings", "Gap Down", "Gap Down", "gap", { gapType: "gapDown", gapStatus: "unfilled" }, { locked: true }),
};

export function marketScanTabs(group) {
  return Object.entries(marketScanPages)
    .filter(([, config]) => config.group === group)
    .map(([slug, config]) => [slug, config.tab]);
}

export function marketScanHref(slug, duration) {
  const config = marketScanPages[slug];
  const query =
    config?.withDuration && duration && duration !== scanDurations[0][0]
      ? `?duration=${duration}`
      : "";
  return `/screener/${slug}${query}`;
}
