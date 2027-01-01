import newsCategoryRedirects from "./news-categories.json";

const PRODUCTION_SITE_URL = "https://equitypandit.com";
const STAGING_SITE_URL = "https://stage.ep.equitypandit.com";
const LOCAL_SITE_URL = "http://localhost:3000";

const currentBranch =
  process.env.NEXT_PUBLIC_DEPLOY_BRANCH ||
  process.env.VERCEL_GIT_COMMIT_REF ||
  process.env.GIT_BRANCH ||
  process.env.BRANCH_NAME ||
  "";

const explicitSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  "";

export const siteUrl = getSiteUrl();

function getSiteUrl() {
  if (explicitSiteUrl.trim()) {
    return trimTrailingSlash(explicitSiteUrl);
  }

  const normalizedBranch = currentBranch.trim().toLowerCase();

  if (normalizedBranch === "production") {
    return STAGING_SITE_URL;
  }

  if (normalizedBranch === "staging" || normalizedBranch === "stage") {
    return STAGING_SITE_URL;
  }

  return process.env.NODE_ENV === "development"
    ? LOCAL_SITE_URL
    : STAGING_SITE_URL;
}

function trimTrailingSlash(value) {
  return String(value).trim().replace(/\/+$/g, "");
}

// metaTitle and metaDescription, when set, are the page's <title> and meta
// description, copied from the same page on the live www.equitypandit.com
// (descriptions longer than 160 characters are shortened, as search results
// cut them there). metaTitle is used as is (no " | EquityPandit" added).
// title and description stay the text shown on the page.

const companiesMetaDescription =
  "Browse NSE and BSE listed companies by name, symbol, BSE code or sector, then open a company page for share price details.";

// Live category pages: /india/, /world/, /business/, /economy/,
// /technology/ and /startup/ (our startups)
const newsCategorySeo = {
  india: {
    metaTitle: "India News Today: Latest Headlines & Top Stories",
    metaDescription:
      "Read the latest India news, including politics, business, technology, markets and major national headlines from EquityPandit.",
    keywords: ["India news", "latest India news", "India headlines", "national news"],
  },
  world: {
    metaTitle: "World News Today: Global Headlines & Key Updates",
    metaDescription:
      "Follow global news and international headlines on politics, business, technology and major events across the world from EquityPandit.",
    keywords: ["world news", "international news", "global headlines", "world news today"],
  },
  business: {
    metaTitle: "Business News Today: Markets, Companies & Economy",
    metaDescription:
      "Get business news from India and global markets, including companies, earnings, industries, interviews and key corporate updates.",
    keywords: ["business news", "business news today", "company news", "market business news"],
  },
  economy: {
    metaTitle: "India Economy News: RBI, Budget, Inflation & GDP",
    metaDescription:
      "Follow India and world economy news on RBI policy, GDP, inflation, the Budget, trade and economic growth.",
    keywords: ["India economy news", "RBI news", "inflation news", "Budget news", "GDP growth"],
  },
  technology: {
    metaTitle: "Technology News Today: AI, Gadgets & Industry",
    metaDescription:
      "Read technology news on AI, gadgets, mobile phones, software, gaming and product launches in India and around the world.",
    keywords: ["technology news", "tech news India", "AI news", "gadget news", "mobile technology"],
  },
  startups: {
    metaTitle: "Startup News India: Funding, Founders & Business",
    metaDescription:
      "Read Indian startup news about funding, venture capital, founders, business growth, mergers and acquisitions, and layoffs.",
    keywords: ["startup news India", "Indian startups", "startup funding", "venture capital", "startup business"],
  },
  markets: {
    metaTitle: "Markets News Today: Stock Market Updates & Analysis",
    metaDescription:
      "Follow the latest Indian stock market news, market updates and investor relevant developments from EquityPandit.",
    keywords: ["markets news", "stock market news", "Indian markets", "market updates"],
  }
};

export const indexCompanyLists = [
  { name: "Nifty 50", coCode: "20559", path: "/list/nifty-50-companies", indexPath: "/indices/nifty-50" },
  { name: "Sensex", coCode: "20558", path: "/list/sensex-companies", indexPath: "/indices/bse-sensex" },
  { name: "Bank Nifty", coCode: "26753", path: "/list/banknifty-companies", indexPath: "/indices/nifty-bank" },
];

export const staticRoutes = [
  {
    path: "/",
    title: "Stock Market Research, News and Screeners",
    description:
      "Track Indian stock market updates, GIFT Nifty, predictions, IPOs, screeners, technical scans and market news.",
    group: "home",
    access: "public",
    keywords: ["stock market", "nifty", "sensex", "ipo", "screeners"]
  },
  {
    path: "/giftnifty",
    title: "GIFT Nifty Live Updates",
    description:
      "Follow GIFT Nifty trends, live market cues and pre-market direction for Indian equities.",
    group: "market",
    access: "public",
    keywords: ["gift nifty", "nifty futures", "market cues"]
  },
  {
    path: "/sgxnifty",
    title: "SGX Nifty Market Cues",
    description:
      "View SGX Nifty and offshore futures cues for Indian stock market opening trends.",
    group: "market",
    access: "public",
    keywords: ["sgx nifty", "nifty futures", "market opening"]
  },
  {
    path: "/ask-the-analyst",
    title: "Ask The Analyst",
    description:
      "Ask market questions and review analyst guidance on stocks, indices and trading setups.",
    metaTitle: "Ask The Analyst - EquityPandit",
    metaDescription:
      "Ask about any stock and get instant expert answers with EquityPandit. Get real-time stock analysis, market insights, and equity research to make smarter investment decisions.",
    group: "market",
    access: "premium",
    keywords: ["stock analyst", "market questions", "trading guidance"]
  },
  {
    path: "/prediction",
    title: "Market Prediction",
    description:
      "Read market predictions for Nifty, Bank Nifty, Sensex and other benchmark indices.",
    group: "prediction",
    access: "premium",
    // The page itself is open to search engines, so list it in the sitemap
    indexable: true,
    keywords: ["market prediction", "nifty prediction", "bank nifty prediction"]
  },
  {
    path: "/fii-dii-data",
    title: "FII DII Data: Live FII & DII Trading Activity on NSE & BSE",
    description:
      "Track the FII DII Data. Understand foreign and domestic institutional investment activity to predict the Banknifty, Nifty & Sensex with buy/sell in cash, f&o & Net",
    group: "market",
    access: "public",
    keywords: [
      "fii dii data",
      "fii dii data today",
      "fii data today",
      "dii data today",
      "fii dii activity",
      "fii dii cash market data",
      "fii dii buying selling data",
      "nse fii dii data",
      "institutional activity",
      "fii net buying",
      "dii net buying"
    ]
  },
  {
    path: "/market-today",
    title: "Stock Market Today: Nifty, Sensex, Gainers & Market Breadth",
    description:
      "Track Indian stock market today with Nifty, Sensex, Bank Nifty, market breadth, top gainers, losers, 52-week highs/lows and world market cues.",
    group: "market",
    access: "public",
    keywords: [
      "stock market today",
      "market today",
      "nifty today",
      "sensex today",
      "bank nifty today",
      "top gainers today",
      "top losers today",
      "market breadth",
      "52 week high stocks",
      "52 week low stocks"
    ]
  },
  {
    path: "/advance-decline-ratio",
    title: "Advance Decline Ratio: NSE & BSE Heatmap",
    description:
      "Explore NSE and BSE market breadth with index advances, declines and a live constituent stock heatmap.",
    group: "market",
    access: "public",
    keywords: [
      "advance decline ratio",
      "market breadth",
      "nse advance decline",
      "bse advance decline",
      "stock heatmap"
    ]
  },
  {
    path: "/about-us",
    title: "About Us",
    description:
      "Learn about EquityPandit, India's trusted stock market research platform. Discover our mission, investment philosophy, expert market analysis, and commitment to helping investors make informed financial decisions.",
    metaTitle: "About Us - EquityPandit",
    group: "company",
    access: "public",
    keywords: [
      "about EquityPandit",
      "stock market research company",
      "investment research India"
    ]
  },
  {
    path: "/contact-us",
    title: "Contact Us",
    description:
      "Get in touch with EquityPandit for stock market research, investment queries, partnerships, or customer support. Contact our team through phone, email, or visit our office.",
    metaTitle: "Contact Us - EquityPandit",
    group: "company",
    access: "public",
    keywords: [
      "contact EquityPandit",
      "EquityPandit support",
      "stock market research support"
    ]
  },
  {
    path: "/advertise-with-us",
    title: "Advertise With Us",
    description:
      "Reach EquityPandit's engaged community of Indian traders and investors through high-visibility display advertising, sponsored content, and newsletter opportunities.",
    group: "company",
    access: "public",
    keywords: [
      "advertise on EquityPandit",
      "stock market website advertising",
      "financial audience advertising India",
      "EquityPandit media kit"
    ]
  },
  {
    path: "/terms-and-conditions",
    title: "Terms and Conditions",
    description:
      "Read EquityPandit's terms and conditions for using market research, stock data, screeners, news and website services.",
    group: "legal",
    access: "public",
    keywords: [
      "EquityPandit terms and conditions",
      "website terms",
      "stock market research terms"
    ]
  },
  {
    path: "/privacy-policy",
    title: "Privacy Policy",
    description:
      "Read EquityPandit's privacy policy to understand how user information, cookies and website data are collected and handled.",
    group: "legal",
    access: "public",
    keywords: [
      "EquityPandit privacy policy",
      "privacy policy",
      "website data privacy"
    ]
  },
  {
    path: "/disclaimer",
    title: "Disclaimer",
    description:
      "Read EquityPandit's disclaimer for stock market research, investment information, trading data and website content.",
    group: "legal",
    access: "public",
    keywords: [
      "EquityPandit disclaimer",
      "stock market disclaimer",
      "investment research disclaimer"
    ]
  },
  {
    path: "/corporate-events",
    title: "Corporate Events",
    description:
      "Explore dividends, bonuses, splits, results and other listed-company corporate actions.",
    group: "corporate",
    access: "public",
    keywords: ["corporate events", "dividend", "bonus", "stock split"],
    // Still a placeholder page (it shows the user profile): keep it out of
    // search and the sitemap until it is built
    noIndex: true
  },
  {
    path: "/market-calendar",
    title: "Market Calendar: Upcoming Corporate Events",
    description:
      "Browse upcoming company events by date, including dividends, splits, bonuses and meetings.",
    group: "corporate",
    access: "public",
    keywords: ["market calendar", "corporate events", "dividend dates", "bonus dates"]
  },
  {
    path: "/ipo",
    title: "Latest IPO News, Open & Upcoming IPOs in India",
    description:
      "Read the latest IPO news in India and explore open, upcoming and recently closed IPOs with issue dates, price bands and listing updates.",
    group: "ipo",
    access: "public",
    keywords: [
      "ipo news",
      "latest ipo news",
      "upcoming ipo",
      "open ipo",
      "ipo India"
    ]
  },
  {
    path: "/ipo/open",
    title: "Open IPOs in India",
    description:
      "Explore open IPOs in India with issue dates, price bands, lot sizes, subscription details and listing information.",
    group: "ipo",
    access: "public",
    keywords: ["open ipo", "ipo subscription", "current ipo"]
  },
  {
    path: "/ipo/closed",
    title: "Closed IPOs in India",
    description:
      "Explore recently closed IPOs in India with issue dates, price bands, subscription details, listing information and other important IPO details.",
    group: "ipo",
    access: "public",
    keywords: ["closed ipo", "recent ipo", "ipo listing"]
  },
  {
    path: "/ipo/upcoming",
    title: "Upcoming IPOs in India",
    description:
      "Explore upcoming IPOs in India with expected issue dates, price bands, lot sizes, listing details and other important IPO information.",
    group: "ipo",
    access: "public",
    keywords: ["upcoming ipo", "new ipo", "ipo calendar"]
  },
  {
    path: "/share-price",
    title: "Latest Share Prices in India: NSE & BSE Stocks",
    description:
      "Check the latest share prices in India with current stock prices, market changes and percentage movements for NSE and BSE listed companies.",
    // Live www.equitypandit.com/shareprice/
    metaTitle: "Share Price and Analysis | EquityPandit",
    group: "stock",
    access: "public",
    keywords: [
      "share price",
      "stock price",
      "NSE share price",
      "BSE share price",
      "Indian stocks"
    ]
  },
  {
    path: "/companies",
    title: "NSE & BSE Listed Companies: Search the Stock Directory",
    description:
      "Browse NSE and BSE listed companies by name, symbol, BSE code or sector, then open a company page for share price details.",
    metaTitle: "NSE & BSE Listed Companies: Search the Stock Directory",
    metaDescription: companiesMetaDescription,
    group: "stock",
    access: "public",
    keywords: [
      "nse listed companies",
      "bse listed companies",
      "list of listed companies",
      "indian stocks list"
    ]
  },
  {
    path: "/stockfact",
    title: "StockFact: Indian Stock Search and Market Facts",
    description:
      "Search Indian stocks, review market facts and explore popular NSE and BSE share price information on StockFact.",
    metaTitle: "Top Stock Research, Screener and Analysis Tool – StockFact",
    metaDescription:
      "Stockfact is the best stock screener and analysis tool by EquityPandit. Get share price, charts, targets, technical and fundamental analysis for any stock.",
    group: "stock",
    access: "public",
    keywords: [
      "stockfact",
      "stock search",
      "Indian stock facts",
      "NSE BSE stocks",
      "share price search"
    ]
  },
  {
    path: "/historical-data",
    title: "Historical Data",
    description:
      "Search historical stock price data, trends and market performance for Indian companies.",
    group: "stock",
    access: "public",
    keywords: ["historical data", "stock history", "price history"],
    // Redirects to /stockfact, so it is not listed in the sitemap
    noIndex: true
  },
  {
    path: "/weekly-outlook",
    title: "Weekly Stock Market Outlook: Indian Stocks & Sectors",
    description:
      "Read this week’s Indian stock market outlook with sector trends, stock analysis, support, resistance and potential trading ranges.",
    group: "stock",
    access: "premium",
    keywords: ["weekly outlook", "stock outlook", "technical view"],
    // The page itself is open to search engines, so list it in the sitemap
    indexable: true
  },
  ...indexCompanyLists.map(({ name, path }) => ({
    path,
    title: `${name} Companies, Weightage & Index Contributors`,
    description: `See which stocks are moving ${name} today. Compare share prices, daily changes, weightage, estimated point contributions and sector performance.`,
    group: "indices",
    access: "public",
    keywords: [`${name} companies`, `${name} weightage`, `${name} contributors`, `${name} sectors`],
  })),
  {
    path: "/indices",
    title: "Indian Stock Market Indices: NSE & BSE Indices",
    description:
      "Track live NSE and BSE benchmark, sector and thematic indices with current values, market changes, highs, lows and previous closes.",
    group: "indices",
    access: "public",
    keywords: [
      "stock market indices",
      "NSE indices",
      "BSE indices",
      "Nifty",
      "Sensex",
      "Bank Nifty"
    ]
  },
  {
    path: "/latest-news",
    title: "Stock Market News",
    description:
      "Read the latest Indian stock market news, Sensex and Nifty updates, business, economy and company coverage from EquityPandit.",
    metaTitle: "Indian Stock Market News: Sensex, Nifty & Business",
    metaDescription:
      "Read the latest Indian market news, Sensex and Nifty updates, business, economy and company coverage from EquityPandit.",
    group: "news",
    access: "public",
    keywords: ["market news", "stock news", "business news"]
  },
  {
    path: "/option-strategies",
    title: "Option Strategies",
    description:
      "Learn and compare option strategies for directional, neutral and volatility-based trades.",
    group: "options",
    access: "public",
    keywords: ["option strategies", "options trading", "derivatives"]
  },
  {
    path: "/screener",
    title: "Stock Screener",
    description:
      "Find Indian stocks using ready-made screeners for gainers, losers, active stocks and price filters.",
    metaTitle: "Screener | EquityPandit",
    group: "screener",
    access: "public",
    keywords: ["stock screener", "top gainers", "top losers"]
  },
  {
    path: "/scans",
    title: "Stock Scans",
    description:
      "Explore technical scans for momentum, trend, volume, candlestick and indicator signals.",
    group: "scans",
    access: "public",
    keywords: ["stock scans", "technical scans", "technical analysis"],
    // Still a placeholder page (it shows the user profile)
    noIndex: true
  },
  {
    path: "/scans/technical",
    title: "Technical Stock Scans",
    description:
      "Run technical scans for moving averages, RSI, MACD, volume, candlestick patterns and more.",
    group: "scans",
    access: "public",
    keywords: ["technical stock scans", "rsi scans", "macd scans"],
    // Still a placeholder page (it shows the user profile)
    noIndex: true
  },
  {
    path: "/login",
    title: "Login",
    description:
      "Login to access EquityPandit profile, watchlist, preferences and portfolio.",
    group: "user",
    access: "public",
    keywords: [
      "EquityPandit login",
      "stock market account",
      "portfolio login",
      "watchlist login"
    ],
    noIndex: true
  },
  {
    path: "/user/profile",
    title: "User Profile",
    description: "Manage your EquityPandit profile and account details.",
    group: "user",
    access: "login",
    keywords: ["profile", "account"],
    noIndex: true
  },
  {
    path: "/user/watchlist",
    title: "Watchlist",
    description: "Track favorite stocks and market instruments in your watchlist.",
    group: "user",
    access: "login",
    keywords: ["watchlist", "stocks"],
    noIndex: true
  },
  {
    path: "/user/preferences",
    title: "Preferences",
    description: "Manage market preferences, alerts and user settings.",
    group: "user",
    access: "login",
    keywords: ["preferences", "settings"],
    noIndex: true
  },
  {
    path: "/user/portfolio",
    title: "Portfolio",
    description: "Review portfolio holdings and market performance.",
    group: "user",
    access: "login",
    keywords: ["portfolio", "holdings"],
    noIndex: true
  }
];

export const screeners = [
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
  "stocks-under-1000-rs"
];

export const companyLetters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

// export const indexExamples = ["nifty-50", "banknifty", "sensex"];
export const sharePriceTodayExamples = ["sensex", "bank-nifty"];
export const stockExamples = ["reliance-industries", "tata-motors", "infosys"];
export const ipoExamples = ["tata-capital-ipo", "nsdl-ipo", "boat-ipo"];

export const newsCategories = [
  ...new Set(newsCategoryRedirects.map(({ slug }) => slug)),
];
export const optionStrategies = [
  "covered-call",
  "protective-put",
  "bull-call-spread",
  "iron-condor"
];

export const technicalScanIndicators = [
  {
    slug: "moving-average",
    title: "Simple Moving Average",
    description: "SMA scans for price crosses, all-SMA trend filters and golden or death cross setups."
  },
  {
    slug: "exponential-moving-average",
    title: "Exponential Moving Average",
    description: "EMA scans for faster trend signals, price crosses and moving-average crossovers."
  },
  {
    slug: "rsi",
    title: "RSI",
    description: "Relative Strength Index scans for oversold, overbought, momentum and divergence signals."
  },
  {
    slug: "macd",
    title: "MACD",
    description: "MACD scans for signal-line crosses, zero-line crosses, histogram turns and divergences."
  },
  {
    slug: "roc",
    title: "ROC",
    description: "Rate of Change scans for momentum crossing zero or turning from positive and negative zones."
  },
  {
    slug: "stochastic",
    title: "Stochastic Oscillator",
    description: "Stochastic scans for overbought, oversold and percent K or percent D crossovers."
  },
  {
    slug: "atr",
    title: "ATR",
    description: "Average True Range scans for volatility expansion, contraction and sudden range spikes."
  },
  {
    slug: "bollinger-band",
    title: "Bollinger Bands",
    description: "Bollinger Band scans for breakouts, breakdowns, band re-entry and squeeze setups."
  },
  {
    slug: "adx",
    title: "ADX / DMI",
    description: "ADX and DMI scans for trend strength, plus DI or minus DI dominance and range conditions."
  },
  {
    slug: "cci",
    title: "CCI",
    description: "Commodity Channel Index scans for oversold exits, overbought exits and zero-line momentum."
  },
  {
    slug: "williams-percent-r",
    title: "Williams %R",
    description: "Williams %R scans for oversold and overbought reversal conditions."
  },
  {
    slug: "supertrend",
    title: "Supertrend",
    description: "Supertrend scans for bullish and bearish trend-line flips."
  },
  {
    slug: "parabolic-sar",
    title: "Parabolic SAR",
    description: "Parabolic SAR scans for bullish and bearish dot flips around price."
  },
  {
    slug: "vwap",
    title: "VWAP",
    description: "VWAP scans for price crossing above or below volume-weighted average price."
  },
  {
    slug: "volume",
    title: "Volume",
    description: "Volume scans for spikes, dry-ups and price moves confirmed by volume."
  },
  {
    slug: "obv",
    title: "OBV",
    description: "On-Balance Volume scans for trend confirmation, new highs or lows and divergence."
  },
  {
    slug: "mfi",
    title: "MFI",
    description: "Money Flow Index scans for volume-weighted overbought and oversold reversals."
  },
  {
    slug: "candlestick",
    title: "Candlestick Patterns",
    description: "Candlestick scans for bullish, bearish and neutral reversal or continuation patterns."
  }
];

export const technicalScanPaths = [
  "moving-average/bullish/close-crossing-5-sma-from-below",
  "moving-average/bearish/close-crossing-5-sma-from-above",
  "moving-average/bullish/close-crossing-10-sma-from-below",
  "moving-average/bearish/close-crossing-10-sma-from-above",
  "moving-average/bullish/close-crossing-20-sma-from-below",
  "moving-average/bearish/close-crossing-20-sma-from-above",
  "moving-average/bullish/close-crossing-50-sma-from-below",
  "moving-average/bearish/close-crossing-50-sma-from-above",
  "moving-average/bullish/close-crossing-100-sma-from-below",
  "moving-average/bearish/close-crossing-100-sma-from-above",
  "moving-average/bullish/close-crossing-200-sma-from-below",
  "moving-average/bearish/close-crossing-200-sma-from-above",
  "moving-average/bullish/price-trading-above-all-smas",
  "moving-average/bearish/price-trading-below-all-smas",
  "moving-average/bullish/20-sma-crossing-50-sma-from-below",
  "moving-average/bearish/20-sma-crossing-50-sma-from-above",
  "moving-average/bullish/50-sma-crossing-200-sma-from-below",
  "moving-average/bearish/50-sma-crossing-200-sma-from-above",
  "exponential-moving-average/bullish/close-crossing-5-ema-from-below",
  "exponential-moving-average/bearish/close-crossing-5-ema-from-above",
  "exponential-moving-average/bullish/close-crossing-10-ema-from-below",
  "exponential-moving-average/bearish/close-crossing-10-ema-from-above",
  "exponential-moving-average/bullish/close-crossing-20-ema-from-below",
  "exponential-moving-average/bearish/close-crossing-20-ema-from-above",
  "exponential-moving-average/bullish/close-crossing-50-ema-from-below",
  "exponential-moving-average/bearish/close-crossing-50-ema-from-above",
  "exponential-moving-average/bullish/close-crossing-100-ema-from-below",
  "exponential-moving-average/bearish/close-crossing-100-ema-from-above",
  "exponential-moving-average/bullish/close-crossing-200-ema-from-below",
  "exponential-moving-average/bearish/close-crossing-200-ema-from-above",
  "exponential-moving-average/bullish/price-trading-above-all-emas",
  "exponential-moving-average/bearish/price-trading-below-all-emas",
  "exponential-moving-average/bullish/20-ema-crossing-50-ema-from-below",
  "exponential-moving-average/bearish/20-ema-crossing-50-ema-from-above",
  "exponential-moving-average/bullish/50-ema-crossing-200-ema-from-below",
  "exponential-moving-average/bearish/50-ema-crossing-200-ema-from-above",
  "rsi/bullish/rsi-crossing-30-from-below",
  "rsi/bullish/rsi-crossing-50-from-below",
  "rsi/bullish/rsi-below-30",
  "rsi/bullish/rsi-bullish-divergence",
  "rsi/bearish/rsi-crossing-70-from-above",
  "rsi/bearish/rsi-crossing-50-from-above",
  "rsi/bearish/rsi-above-70",
  "rsi/bearish/rsi-bearish-divergence",
  "macd/bullish/macd-line-crossing-signal-line-from-below",
  "macd/bullish/macd-crossing-zero-from-below",
  "macd/bullish/macd-histogram-turning-positive",
  "macd/bullish/macd-bullish-divergence",
  "macd/bearish/macd-line-crossing-signal-line-from-above",
  "macd/bearish/macd-crossing-zero-from-above",
  "macd/bearish/macd-histogram-turning-negative",
  "macd/bearish/macd-bearish-divergence",
  "roc/bullish/roc-crossing-zero-from-below",
  "roc/bullish/roc-turning-up-from-negative",
  "roc/bearish/roc-crossing-zero-from-above",
  "roc/bearish/roc-turning-down-from-positive",
  "stochastic/bullish/stochastic-crossing-20-from-below",
  "stochastic/bullish/percent-k-crossing-percent-d-from-below",
  "stochastic/bullish/stochastic-below-20",
  "stochastic/bearish/stochastic-crossing-80-from-above",
  "stochastic/bearish/percent-k-crossing-percent-d-from-above",
  "stochastic/bearish/stochastic-above-80",
  "atr/atr-expansion",
  "atr/atr-contraction",
  "atr/atr-percent-spike-above-average",
  "bollinger-band/bullish/close-crossing-upper-band-from-below",
  "bollinger-band/bullish/close-crossing-lower-band-from-below",
  "bollinger-band/bearish/close-crossing-lower-band-from-above",
  "bollinger-band/bearish/close-crossing-upper-band-from-above",
  "bollinger-band/bollinger-band-squeeze",
  "adx/bullish/plus-di-crossing-minus-di-from-below",
  "adx/bullish/adx-crossing-25-from-below-with-plus-di-dominant",
  "adx/bearish/plus-di-crossing-minus-di-from-above",
  "adx/bearish/adx-crossing-25-from-below-with-minus-di-dominant",
  "adx/neutral/adx-above-25-strong-trend",
  "adx/neutral/adx-below-20-weak-trend-range-bound",
  "cci/bullish/cci-crossing-minus-100-from-below",
  "cci/bullish/cci-crossing-zero-from-below",
  "cci/bearish/cci-crossing-100-from-above",
  "cci/bearish/cci-crossing-zero-from-above",
  "williams-percent-r/bullish/williams-r-crossing-minus-80-from-below",
  "williams-percent-r/bearish/williams-r-crossing-minus-20-from-above",
  "supertrend/bullish/supertrend-flip-bullish",
  "supertrend/bearish/supertrend-flip-bearish",
  "parabolic-sar/bullish/sar-flip-bullish",
  "parabolic-sar/bearish/sar-flip-bearish",
  "vwap/bullish/close-crossing-vwap-from-below",
  "vwap/bearish/close-crossing-vwap-from-above",
  "volume/volume-spike-2x-20-day-average",
  "volume/volume-spike-3x-20-day-average",
  "volume/volume-dry-up-below-50-percent-average",
  "volume/bullish/price-up-with-volume-spike",
  "volume/bearish/price-down-with-volume-spike",
  "obv/bullish/obv-crossing-obv-sma-from-below",
  "obv/bullish/obv-making-new-20-day-high",
  "obv/bullish/obv-bullish-divergence",
  "obv/bearish/obv-crossing-obv-sma-from-above",
  "obv/bearish/obv-making-new-20-day-low",
  "obv/bearish/obv-bearish-divergence",
  "mfi/bullish/mfi-crossing-20-from-below",
  "mfi/bearish/mfi-crossing-80-from-above",
  "candlestick/bullish/hammer",
  "candlestick/bullish/inverted-hammer",
  "candlestick/bullish/bullish-engulfing",
  "candlestick/bullish/piercing-line",
  "candlestick/bullish/morning-star",
  "candlestick/bullish/three-white-soldiers",
  "candlestick/bullish/bullish-harami",
  "candlestick/bullish/dragonfly-doji",
  "candlestick/bullish/tweezer-bottom",
  "candlestick/bullish/bullish-marubozu",
  "candlestick/bearish/hanging-man",
  "candlestick/bearish/shooting-star",
  "candlestick/bearish/bearish-engulfing",
  "candlestick/bearish/dark-cloud-cover",
  "candlestick/bearish/evening-star",
  "candlestick/bearish/three-black-crows",
  "candlestick/bearish/bearish-harami",
  "candlestick/bearish/gravestone-doji",
  "candlestick/bearish/tweezer-top",
  "candlestick/bearish/bearish-marubozu",
  "candlestick/neutral/doji",
  "candlestick/neutral/spinning-top",
  "candlestick/neutral/long-legged-doji"
];

export function titleFromSlug(slug) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getStockSlug(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/\b(limited|ltd|private|pvt)\b/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-+/g, "-");
}

export function normalizePath(slug) {
  if (!slug || slug.length === 0) {
    return "/";
  }

  return `/${slug.join("/")}`.replace(/\/+$/g, "");
}

export function routeToSlug(path) {
  return path === "/" ? [] : path.replace(/^\/|\/$/g, "").split("/");
}

export function getAllKnownPaths() {
  return [
    ...staticRoutes.map((route) => route.path),
    ...companyLetters.map((letter) => `/companies/${letter}`),
    // ...indexExamples.map((name) => `/prediction/${name}`),
    ...stockExamples.flatMap((name) => [
      `/corporate-events/${name}`,
      // Share price takes a symbol (/share-price/adanient); company slugs like
      // reliance-industries show "Share Price Not Found"
      // `/share-price/${name}`,
      // Historical data takes a symbol (/historical-data/reliance), so these
      // company slugs are 404s
      // `/historical-data/${name}`,
      `/weekly-outlook/${name}`
    ]),
    ...sharePriceTodayExamples.map((name) => `/share-price/today/${name}`),
    // These example IPOs are no longer listed, so their pages are 404s
    // ...ipoExamples.map((name) => `/ipo/${name}`),
    // ...indexExamples.map((name) => `/indices/${name}`),
    // ...newsCategories.flatMap((category) => [
    //   `/latest-news/${category}`,
    //   `/latest-news/${category}/${category}-market-update`
    // ]),
    ...newsCategories.map((category) => `/latest-news/${category}`),
    ...optionStrategies.map((name) => `/option-strategies/${name}`),
    ...screeners.map((name) => `/screener/${name}`),
    ...technicalScanIndicators.map((indicator) => `/scans/technical/${indicator.slug}`),
    ...technicalScanPaths.map((path) => `/scans/technical/${path}`)
  ];
}

export function resolveRoute(slug) {
  const path = normalizePath(slug);

  const staticRoute = staticRoutes.find((route) => route.path === path);

  if (staticRoute) {
    return {
      ...staticRoute,
      canonicalPath: path,
      params: {},
      label: staticRoute.title
    };
  }

  const parts = routeToSlug(path);
  const [section, second, third, ...rest] = parts;

  if (section === "prediction" && second && parts.length === 2) {
    const label = titleFromSlug(second);
    return dynamicRoute(path, "prediction", `${label} Prediction`, `Read ${label} prediction, trend view, support, resistance and market outlook.`, { indexName: second });
  }

  if (section === "corporate-events" && second && parts.length === 2) {
    const label = titleFromSlug(second);
    return dynamicRoute(path, "corporate", `${label} Corporate Events`, `Track dividends, results, splits, bonuses and other corporate events for ${label}.`, { stockName: second }, placeholderPage);
  }

  if (section === "ipo" && second && parts.length === 2) {
    const label = titleFromSlug(second);
    return dynamicRoute(path, "ipo", `${label}`, `Review ${label} IPO details, subscription status, issue information and listing updates.`, { ipoName: second });
  }

  if (section === "companies" && companyLetters.includes(second) && parts.length === 2) {
    return dynamicRoute(path, "stock", `NSE & BSE Listed Companies Starting with ${second}`, `Browse NSE and BSE listed companies starting with ${second} by name, symbol, BSE code or sector. Open a company page for share price details.`, { letter: second }, {
      metaTitle: `NSE & BSE Listed Companies Starting with ${second} | Stock Directory`,
      metaDescription: `Browse NSE and BSE listed companies starting with ${second} by name, symbol, BSE code or sector. Open a company page for share price details.`
    });
  }

  if (section === "share-price" && second && parts.length === 2) {
    const label = titleFromSlug(second);
    return dynamicRoute(path, "stock", `${label} Share Price`, `Check ${label} share price, stock performance, market data and trading context.`, { stockName: second });
  }

  if (section === "share-price" && second === "today" && third && parts.length === 3) {
    const label = titleFromSlug(third);
    return dynamicRoute(path, "indices", `${label} Share Price Today`, `Check ${label} share price today with current market movement, trend context and key trading levels.`, { indexName: third }, placeholderPage);
  }

  if (section === "technical-chart" && second && parts.length === 2) {
    const symbol = second.toUpperCase();
    return dynamicRoute(path, "stock", `${symbol} Technical Chart`, `Explore ${symbol} candlestick charts, trading volume and historical stock prices.`, { stockName: second });
  }

  if (section === "historical-data" && second && parts.length === 2) {
    const label = titleFromSlug(second);
    return dynamicRoute(path, "stock", `${label} Historical Data`, `View ${label} historical price data, market trends and long-term performance.`, { stockName: second });
  }

  if (section === "weekly-outlook" && second && parts.length === 2) {
    const label = titleFromSlug(second);
    return dynamicRoute(
      path,
      "stock",
      `${label} Weekly Outlook`,
      `Read the weekly technical outlook for ${label}, including support, resistance and its expected trading range.`,
      { stockName: second, indexable: true },
    );
  }

  if (section === "indices" && second && parts.length === 2) {
    const label = titleFromSlug(second);
    return dynamicRoute(path, "indices", `${label} Index`, `Track ${label} index movement, constituents, market breadth and technical levels.`, { indicesName: second });
  }

  if (section === "latest-news" && second && !third && parts.length === 2) {
    const label = titleFromSlug(second);
    return dynamicRoute(path, "news", `${label} News`, `Read latest ${label.toLowerCase()} news, market updates and investor-relevant developments.`, { category: second }, newsCategorySeo[second]);
  }

  if (section === "latest-news" && second && third && parts.length === 3) {
    const label = titleFromSlug(third);
    return dynamicRoute(path, "news", label, `Read ${label.toLowerCase()} with market context, company details and investor takeaways.`, { category: second, newsSlug: third });
  }

  if (section === "option-strategies" && second && parts.length === 2) {
    const label = titleFromSlug(second);
    return dynamicRoute(path, "options", `${label} Option Strategy`, `Understand the ${label} option strategy, payoff behavior, risk profile and ideal market condition.`, { strategyName: second }, placeholderPage);
  }

  if (section === "screener" && second && parts.length === 2) {
    const label = titleFromSlug(second);
    return dynamicRoute(path, "screener", label, `Use the ${label} screener to find Indian stocks matching this market filter.`, { screenName: second });
  }

  if (section === "scans" && second === "technical" && third && rest.length >= 1) {
    const scanSlug = [third, ...rest].join("/");
    const signal = titleFromSlug(parts[parts.length - 1]);
    return dynamicRoute(path, "scans", signal, `Find stocks matching the ${signal.toLowerCase()} technical scan with indicator category and signal type.`, { scanPath: scanSlug }, placeholderPage);
  }

  if (section === "scans" && second === "technical" && third && parts.length === 3) {
    const indicator = technicalScanIndicators.find((item) => item.slug === third);
    const label = indicator?.title ?? titleFromSlug(third);

    return dynamicRoute(
      path,
      "scans",
      `${label} Scans`,
      indicator?.description ??
      `Explore all ${label} technical scans with bullish, bearish and neutral signals.`,
      { indicator: third },
      placeholderPage
    );
  }

  return null;
}

// Pages that still show only the generic route page (a header, sample tables
// and locked sections), with no real data: kept out of search and the
// sitemap until they are built
const placeholderPage = { noIndex: true };

function dynamicRoute(
  path,
  group,
  title,
  description,
  params,
  extra = {}
) {
  return {
    path,
    title,
    description,
    group,
    keywords: [title.toLowerCase(), group, "equitypandit"],
    access: getDynamicAccess(path, group),
    dynamic: true,
    canonicalPath: path,
    params,
    label: title,
    ...extra
  };
}

// True when search engines may index the route, so it also goes in the
// sitemap. Login and premium routes stay out unless marked indexable.
export function isIndexableRoute(route) {
  return Boolean(
    route &&
    !route.noIndex &&
    (route.access === "public" || route.indexable)
  );
}

function getDynamicAccess(path, group) {
  if (group === "prediction" || path.startsWith("/weekly-outlook/")) {
    return "premium";
  }

  if (path.startsWith("/user/")) {
    return "login";
  }

  return "public";
}
