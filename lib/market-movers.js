// metaTitle and metaDescription are the page's <title> and meta description,
// the same as the live www.equitypandit.com pages (/top-gainers/,
// /stocks-under-10-rs/ and so on), with descriptions over 160 characters
// shortened. metaTitle is used as is, without the
// layout's " | EquityPandit". title, heading and description are shown on the
// page. Read metaDescription through getMetaDescription(), which fills in
// "{year}".

// The penny stocks description shows the current year (in India), like the
// live page. It is filled in when read, so it changes on 1 January without a
// restart.
export function getMetaDescription(config) {
  const year = new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    timeZone: "Asia/Kolkata"
  }).format(new Date());

  return String(config?.metaDescription ?? "").replaceAll("{year}", year);
}

export function getMarketMoverPageTitle(config, page) {
  const title = config?.heading === "Penny Stocks"
    ? `Penny Stocks Today: NSE & BSE Screener | Page ${page} List`
    : config?.heading?.startsWith("Stocks Under ")
      ? `${config.heading}: NSE & BSE Stock Screener Page ${page}`
      : `${config?.heading} Stocks Today: NSE & BSE Screener Page ${page}`;

  return title;
}

export function getMarketMoverPageDescription(config, page) {
  return `${getMetaDescription(config)} Page ${page}.`;
}

export const marketMoverPages = {
  "penny-stocks-list-in-india": {
    title: "NSE Penny Stocks List in India",
    heading: "Penny Stocks",
    description:
      "Explore penny stocks listed on NSE and BSE with price, change and 52-week range data.",
    metaTitle: "Penny Stocks in India: NSE & BSE List and Prices Today",
    metaDescription:
      "Compare penny stocks in India by current price, recent performance and market trends across NSE and BSE in {year}.",
    keywords: [
      "penny stocks",
      "penny stocks list in India",
      "NSE penny stocks",
      "BSE penny stocks"
    ],
    type: "price-scan",
    filters: "exchange"
  },
  ...Object.fromEntries(
    [10, 20, 40, 50, 100, 500, 1000].map((maxPrice) => [
      `stocks-under-${maxPrice}-rs`,
      {
        title: `NSE Stocks Below ₹${maxPrice}`,
        heading: `Stocks Below ₹${maxPrice}`,
        description: `Explore NSE and BSE stocks trading below ₹${maxPrice} with price, change and 52-week range data.`,
        metaTitle: `Stocks Under ₹${maxPrice}: NSE & BSE Stock Screener and Prices`,
        metaDescription: `Explore NSE and BSE stocks under ₹${maxPrice} with current prices, daily changes and 52-week ranges.`,
        keywords: [
          `stocks under ${maxPrice} rs`,
          `NSE stocks below ${maxPrice}`,
          `BSE stocks below ${maxPrice}`,
          `shares below ${maxPrice} rupees`
        ],
        type: "price-scan",
        maxPrice,
        filters: "exchange"
      }
    ])
  ),
  "top-gainers": {
    title: "NSE Top Gainers Today",
    heading: "Top Gainers",
    description:
      "Discover the strongest-performing Nifty stocks in today's market session.",
    metaTitle: "Top Gainers Today: NSE & BSE Stocks Ranked by Rise",
    metaDescription:
      "Find today's top NSE and BSE gainers, compare price changes, and track market momentum in one screener.",
    keywords: [
      "top gainers",
      "NSE top gainers",
      "top gainers today",
      "Nifty top gainers"
    ],
    kicker: "NIFTY • TODAY",
    type: "movers",
    tone: "positive",
    filters: "exchange-period"
  },
  "top-losers": {
    title: "NSE Top Losers Today",
    heading: "Top Losers",
    description:
      "Track the Nifty stocks with the largest price declines in today's market session.",
    metaTitle: "Top Losers Today: NSE & BSE Stocks Ranked by Decline",
    metaDescription:
      "Find today's top NSE and BSE losers, compare price drops, and track market momentum in one screener.",
    keywords: [
      "top losers",
      "NSE top losers",
      "top losers today",
      "Nifty top losers"
    ],
    kicker: "NIFTY • TODAY",
    type: "movers",
    tone: "negative",
    filters: "exchange-period"
  },
  "52-week-high-stocks": {
    title: "52 Week High Stocks",
    heading: "52 Week High",
    description:
      "Find NSE stocks trading at or close to their highest price of the last 52 weeks.",
    metaTitle: "52-Week High Stocks Today: NSE & BSE Market List and Trends",
    metaDescription:
      "Find NSE and BSE stocks near their 52-week highs with current prices, daily changes and market data.",
    keywords: [
      "52 week high stocks",
      "NSE 52 week high",
      "stocks at 52 week high",
      "new high stocks"
    ],
    kicker: "NSE • 52 WEEK",
    type: "range",
    tone: "positive",
    filters: "exchange"
  },
  "52-week-low-stocks": {
    title: "52 Week Low Stocks",
    heading: "52 Week Low",
    description:
      "Find NSE stocks trading at or close to their lowest price of the last 52 weeks.",
    metaTitle: "52-Week Low Stocks Today: NSE & BSE Market List and Trends",
    metaDescription:
      "Find NSE and BSE stocks near their 52-week lows with current prices, daily changes and market data.",
    keywords: [
      "52 week low stocks",
      "NSE 52 week low",
      "stocks at 52 week low",
      "new low stocks"
    ],
    kicker: "NSE • 52 WEEK",
    type: "range",
    tone: "negative",
    filters: "exchange"
  },
  "most-active-stocks": {
    title: "Most Active Stocks Today",
    heading: "Most Active",
    description:
      "Track the most actively traded Nifty stocks ranked by traded value today.",
    metaTitle: "Most Active Stocks Today: NSE & BSE Trading List and Trends",
    metaDescription:
      "Compare today's most active NSE and BSE stocks by trading value, price changes and market activity.",
    keywords: [
      "most active stocks",
      "NSE most active stocks",
      "most active stocks today",
      "active shares today"
    ],
    kicker: "NIFTY • BY VALUE",
    type: "active",
    tone: "neutral",
    filters: "exchange"
  }
};

export const marketMoverTabs = [
  ["top-gainers", "Top Gainers"],
  ["top-losers", "Top Losers"],
  ["52-week-high-stocks", "52W High"],
  ["52-week-low-stocks", "52W Low"],
  ["most-active-stocks", "Most Active"]
];

export const priceScanTabs = [
  ["penny-stocks-list-in-india", "Penny Stocks"],
  ...[10, 20, 40, 50, 100, 500, 1000].map((price) => [
    `stocks-under-${price}-rs`,
    `Below ₹${price}`
  ])
];

function getPreviousClose(directValue, price, change) {
  if (directValue !== undefined && directValue !== null && directValue !== "") {
    return directValue;
  }

  const numericPrice = Number(price);
  const numericChange = Number(change);
  return Number.isFinite(numericPrice) && Number.isFinite(numericChange)
    ? numericPrice - numericChange
    : null;
}

// The feeds spell the company code differently
function rowCoCode(row) {
  return row.co_code ?? row.CO_CODE ?? row.Co_Code ?? row.coCode;
}

// The streamed first page and subsequent filter requests use the same row format.
export function normalizeMarketMoverRow(row, slug) {
  const currentSlug = String(slug || "");
  row = row || {};
  const updatedAt = row.updatedAt || row.Upd_Time || row.upd_time || row.updateTime;

  if (
    currentSlug === "penny-stocks-list-in-india" ||
    currentSlug.startsWith("stocks-under-")
  ) {
    return {
      key: row.coCode,
      updatedAt,
      coCode: rowCoCode(row),
      symbol: row.symbol,
      name: row.coName,
      price: row.price,
      open:
        row.open ??
        row.Price ??
        row.openPrice ??
        row.open_Price ??
        row.Open_Price,
      high: row.high ?? row.dayHigh ?? row.highPrice ?? row.High,
      low: row.low ?? row.dayLow ?? row.lowPrice ?? row.Low,
      previousClose: getPreviousClose(
        row.prevClose ?? row.previousClose ?? row.PrevClose ?? row.prv_price,
        row.price,
        row.diff,
      ),
      change: row.diff,
      changePercent: row.chng,
      weekHigh: row.high52,
      weekLow: row.low52,
    };
  }

  if (
    currentSlug === "52-week-high-stocks" ||
    currentSlug === "52-week-low-stocks"
  ) {
    return {
      key: row.scripCode || row.coCode || row.symbol || row.name,
      updatedAt,
      coCode: row.coCode,
      symbol: row.symbol,
      name: row.name,
      price: row.price,
      open: row.open,
      high: row.high,
      low: row.low,
      previousClose: row.previousClose,
      weekHigh: row.weekHigh,
      weekLow: row.weekLow,
      change: row.priceChange,
      changePercent: row.percent,
    };
  }

  return {
    key: row.sc_code,
    updatedAt,
    coCode: rowCoCode(row),
    symbol: row.symbol,
    name: row.lname || row.co_name,
    price: row.close_price ?? row.Close_price,
    open:
      row.Open_Price ??
      row.open_Price ??
      row.open_price ??
      row.DayOpen ??
      row.dayOpen ??
      row.Open ??
      row.open,

    high: row.high_price ?? row.High ?? row.DayHigh ?? row.dayHigh ?? row.high,

    low:
      row.low_price ??
      row.low_Price ??
      row.Low ??
      row.DayLow ??
      row.dayLow ??
      row.low,
    previousClose: getPreviousClose(
      row.PrevClose ?? row.prevClose ?? row.prev_close ?? row.prv_price,
      row.close_price ?? row.Close_price,
      row.netchg,
    ),
    change: row.netchg,
    changePercent: row.perchg,
    weekHigh: row["52WeekHigh"] || row["HI_52_WK"],
    weekLow: row["52WeekLow"] || row["LO_52_WK"],
  };
}
