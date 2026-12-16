// Content and FAQs for the /screener/[slug] pages, in the same shape as
// lib/market-mover-content.js so MarketMoverContent can render it.
const pageContent = {
  "upper-circuit": {
    title: "Understanding Upper Circuit Stocks",
    intro: "An upper circuit is the maximum price a stock is allowed to rise to in a single trading session. Exchanges set these price bands to limit extreme volatility, and a stock hits its upper circuit when buy orders far outnumber sell orders at that price.",
    sections: [
      { heading: "Why Stocks Hit the Upper Circuit", items: [["Positive news", "Strong results, large orders, mergers or policy changes can trigger heavy buying."], ["Low free float", "Shares with limited supply can reach the price limit quickly when demand rises."], ["Speculative interest", "Sudden momentum or tips may push small-cap stocks to their limits."]] },
      { heading: "What to Watch", body: "When a stock is locked at its upper circuit, there are often few or no sellers, so buying can be difficult. Check trading volume, the reason for the move and the company's fundamentals before acting on the price alone." }
    ],
    faqs: [["What is an upper circuit?", "It is the highest price at which a stock can trade during a session, based on the price band set by the exchange."], ["Can I buy a stock that is in the upper circuit?", "You can place a buy order, but it may not be executed if there are no sellers at the circuit price."], ["How are circuit limits decided?", "NSE and BSE assign price bands such as 2%, 5%, 10% or 20% based on a stock's category, volatility and surveillance status."], ["Is an upper circuit always a good sign?", "Not necessarily. It shows strong demand, but the move may be speculative or short-lived, so research the reason behind it."]]
  },
  "lower-circuit": {
    title: "Understanding Lower Circuit Stocks",
    intro: "A lower circuit is the minimum price a stock is allowed to fall to in a single trading session. A stock hits its lower circuit when sell orders heavily outweigh buy orders, and trading below that price is blocked for the day.",
    sections: [
      { heading: "Why Stocks Hit the Lower Circuit", items: [["Negative news", "Weak results, governance concerns, defaults or regulatory action can trigger heavy selling."], ["Panic selling", "Sharp market falls can push vulnerable stocks to their price limits."], ["Low liquidity", "Thinly traded shares may fall to the limit on relatively small selling volumes."]] },
      { heading: "What to Watch", body: "A stock locked at its lower circuit may have few buyers, making it hard to exit. Look at the cause of the fall, pending sell quantity and company announcements before deciding whether the drop is temporary." }
    ],
    faqs: [["What is a lower circuit?", "It is the lowest price at which a stock can trade during a session, based on the exchange's price band."], ["Can I sell a stock that is in the lower circuit?", "You can place a sell order, but it may not be executed if there are no buyers at the circuit price."], ["Does a lower circuit mean the stock will keep falling?", "Not always. It shows strong selling pressure, but the price may stabilise once the reason for the fall is understood."], ["Should I buy stocks in the lower circuit?", "Only after researching why the stock fell. A low price can be a value opportunity or a sign of serious business risk."]]
  },
  "out-performers": {
    title: "Understanding Out Performer Stocks",
    intro: "Out performers are stocks that have delivered higher returns than the benchmark index over a selected period, such as one month, one year or three years. They show where the market's strongest relative strength lies.",
    sections: [
      { heading: "Why Track Out Performers?", items: [["Relative strength", "Find stocks rising faster than the broader market."], ["Sector leadership", "Spot sectors and themes that are attracting investor interest."], ["Longer-term trends", "Compare several durations to see whether strength is consistent or short-lived."]] },
      { heading: "Using the Duration Filter", body: "Switch between 1M, 3M, 6M, 1Y, 2Y and 3Y to compare short-term momentum with long-term performance. A stock that leads across several periods often reflects steady business growth rather than a one-off move." }
    ],
    faqs: [["What is an out performer stock?", "It is a stock whose return over the selected period is higher than that of the benchmark index."], ["Will out performers keep beating the market?", "Past performance does not guarantee future returns. Valuation, earnings growth and market conditions all matter."], ["Which duration should I use?", "Shorter periods show momentum, while one to three years show more durable performance."], ["How often is this list updated?", "The list is refreshed with the latest available market data."]]
  },
  "under-performers": {
    title: "Understanding Under Performer Stocks",
    intro: "Under performers are stocks that have returned less than the benchmark index over a selected period. They highlight where the market is weakest and where investor confidence may be falling.",
    sections: [
      { heading: "Why Track Under Performers?", items: [["Identify weakness", "See which stocks and sectors are lagging the broader market."], ["Review holdings", "Check whether stocks you own are consistently trailing the index."], ["Research turnarounds", "Some laggards may recover if their business outlook improves."]] },
      { heading: "Using the Duration Filter", body: "Compare 1M to 3Y returns to tell a short-term dip from long-term weakness. Persistent underperformance across several periods often points to deeper business or sector problems." }
    ],
    faqs: [["What is an under performer stock?", "It is a stock whose return over the selected period is lower than that of the benchmark index."], ["Should I sell under performing stocks?", "Not automatically. Review the company's fundamentals and the reason for the weakness before deciding."], ["Can under performers become good investments?", "Some do recover, but a low price alone is not a reason to buy. Look for improving earnings and business conditions."], ["How often is this list updated?", "The list is refreshed with the latest available market data."]]
  },
  "bullish-stocks": {
    title: "Understanding Bullish Stocks",
    intro: "Bullish stocks are shares showing positive technical signals at the start of the trading day, such as a strong opening, price strength or favourable chart patterns. They help traders spot possible upside momentum early in the session.",
    sections: [
      { heading: "What Makes a Stock Bullish?", items: [["Price strength", "The stock opens or trades above key levels from the previous session."], ["Momentum", "Buying interest and rising prices suggest demand may continue."], ["Technical setup", "Chart patterns and indicators point to a possible upward move."]] },
      { heading: "How to Use This List", body: "Treat bullish signals as a starting point for research. Confirm the move with volume, support and resistance levels and company news, and always plan a stop-loss to manage risk." }
    ],
    faqs: [["What are bullish stocks?", "They are stocks showing technical signals that suggest prices may rise in the near term."], ["Are bullish signals always correct?", "No. Signals can fail, especially in volatile markets, so use them with risk management."], ["Is this list useful for intraday trading?", "Yes. It is built from morning market signals and is mainly useful for short-term traders."], ["Why do I need to sign in?", "Stock signals are available to signed-in EquityPandit users."]]
  },
  "bearish-stocks": {
    title: "Understanding Bearish Stocks",
    intro: "Bearish stocks are shares showing negative technical signals at the start of the trading day, such as a weak opening, price weakness or unfavourable chart patterns. They help traders spot possible downside momentum early in the session.",
    sections: [
      { heading: "What Makes a Stock Bearish?", items: [["Price weakness", "The stock opens or trades below key levels from the previous session."], ["Selling pressure", "Falling prices and active selling suggest weakness may continue."], ["Technical setup", "Chart patterns and indicators point to a possible downward move."]] },
      { heading: "How to Use This List", body: "Use bearish signals to review risk in your positions or to research short-term trading ideas. Confirm with volume and news, and use a stop-loss to limit losses." }
    ],
    faqs: [["What are bearish stocks?", "They are stocks showing technical signals that suggest prices may fall in the near term."], ["Should I sell a stock that appears on this list?", "Not automatically. A bearish signal is short-term and should be weighed against your investment plan and the company's fundamentals."], ["Is this list useful for intraday trading?", "Yes. It is built from morning market signals and is mainly useful for short-term traders."], ["Why do I need to sign in?", "Stock signals are available to signed-in EquityPandit users."]]
  },
  "up-trend-stocks": {
    title: "Understanding Up Trend Stocks",
    intro: "Up trend stocks are shares that have been rising continuously over several sessions, forming higher highs and higher lows. A steady uptrend shows sustained buying interest rather than a single-day jump.",
    sections: [
      { heading: "Why Track Up Trend Stocks?", items: [["Sustained momentum", "Continuous gains suggest steady demand for the stock."], ["Trend following", "Traders often prefer to trade in the direction of an established trend."], ["Sector signals", "Several stocks trending up in one sector can point to a wider theme."]] },
      { heading: "Things to Keep in Mind", body: "Long uptrends can become overextended. Check valuation, volume and support levels, and watch for signs of a reversal such as a sharp fall on high volume." }
    ],
    faqs: [["What is an up trend stock?", "It is a stock whose price has been rising continuously over several trading sessions."], ["How long can an uptrend last?", "It varies. Some trends last days, others months, depending on earnings, news and market conditions."], ["Is it too late to buy a stock in an uptrend?", "Not necessarily, but buying after a long rise carries more risk. Look for pullbacks to support and use a stop-loss."], ["Why do I need to sign in?", "Stock signals are available to signed-in EquityPandit users."]]
  },
  "down-trend-stocks": {
    title: "Understanding Down Trend Stocks",
    intro: "Down trend stocks are shares that have been falling continuously over several sessions, forming lower highs and lower lows. A steady downtrend shows persistent selling pressure.",
    sections: [
      { heading: "Why Track Down Trend Stocks?", items: [["Spot weakness", "Continuous declines highlight stocks under sustained pressure."], ["Manage risk", "Review holdings that keep falling before losses grow."], ["Watch for reversals", "Some downtrends end with a recovery once selling is exhausted."]] },
      { heading: "Things to Keep in Mind", body: "Buying a falling stock can be risky because the decline may continue. Wait for signs of stabilisation, such as higher lows or improving volume, and check the reason behind the fall." }
    ],
    faqs: [["What is a down trend stock?", "It is a stock whose price has been falling continuously over several trading sessions."], ["Should I buy stocks in a downtrend?", "It is risky. Wait for evidence that the trend is reversing and confirm the company's fundamentals first."], ["What causes a downtrend?", "Weak earnings, negative news, sector weakness or a broad market fall can all cause prolonged declines."], ["Why do I need to sign in?", "Stock signals are available to signed-in EquityPandit users."]]
  },
  "near-52-week-high": {
    title: "Understanding Stocks Near 52-Week High",
    intro: "These are stocks trading close to the highest price they have reached in the past year. Traders watch them because a move above the 52-week high can signal a breakout and fresh momentum.",
    sections: [
      { heading: "Why Stocks Near 52-Week Highs Matter", items: [["Breakout potential", "A close above the yearly high can attract new buyers."], ["Strong demand", "Trading near the high shows the stock is holding its gains."], ["Resistance level", "The previous high may also act as resistance where selling appears."]] },
      { heading: "How to Use This List", body: "Watch how the stock behaves at its 52-week high. A breakout on strong volume is more convincing than a weak test of the level. Combine the price action with company news and fundamentals." }
    ],
    faqs: [["What does near 52-week high mean?", "It means the stock is trading close to its highest price of the past 52 weeks."], ["Is a stock near its 52-week high a good buy?", "It shows strength, but it may also face resistance. Confirm with volume and fundamentals."], ["What is a 52-week high breakout?", "It is when a stock moves and closes above its highest price of the past year."], ["Why do I need to sign in?", "Stock signals are available to signed-in EquityPandit users."]]
  },
  "near-52-week-low": {
    title: "Understanding Stocks Near 52-Week Low",
    intro: "These are stocks trading close to the lowest price they have reached in the past year. They may attract value investors, but they can also signal continued weakness.",
    sections: [
      { heading: "Why Stocks Near 52-Week Lows Matter", items: [["Possible value", "A low price may create an opportunity if the business is sound."], ["Support level", "The previous low may act as support where buyers step in."], ["Breakdown risk", "A close below the yearly low can lead to further selling."]] },
      { heading: "How to Use This List", body: "Find out why the stock is near its low before acting. Weak earnings or governance issues can keep pushing the price down, while a temporary market fall may create value." }
    ],
    faqs: [["What does near 52-week low mean?", "It means the stock is trading close to its lowest price of the past 52 weeks."], ["Is a stock near its 52-week low cheap?", "Not necessarily. A low price can reflect real business problems, so check fundamentals first."], ["What happens if a stock breaks its 52-week low?", "It can trigger more selling, as the level often acts as support."], ["Why do I need to sign in?", "Stock signals are available to signed-in EquityPandit users."]]
  },
  "top-fundamental-rating": {
    title: "Understanding Top Fundamental Rating Stocks",
    intro: "Top fundamental rating stocks are companies that score highly on business quality measures such as profitability, growth, balance-sheet strength and valuation. The rating helps investors shortlist financially strong businesses.",
    sections: [
      { heading: "What the Fundamental Rating Considers", items: [["Profitability", "Margins, return on equity and consistency of earnings."], ["Financial strength", "Debt levels, cash flow and balance-sheet health."], ["Growth and valuation", "Revenue and profit growth compared with the stock's price."]] },
      { heading: "How to Use This List", body: "Use the rating as a starting point for long-term research. Read the company's results, understand its business and compare valuation with peers before investing." }
    ],
    faqs: [["What is a fundamental rating?", "It is a score that summarises a company's financial health, profitability, growth and valuation."], ["Are top-rated stocks safe investments?", "No investment is risk-free. A high rating indicates strong fundamentals but does not guarantee returns."], ["Is this list for long-term investors?", "Yes. Fundamental ratings are most useful for medium- to long-term investing decisions."], ["Why do I need to sign in?", "Rating lists are available to signed-in EquityPandit users."]]
  },
  "top-technical-rating": {
    title: "Understanding Top Technical Rating Stocks",
    intro: "Top technical rating stocks are shares that score highly on chart-based measures such as trend, momentum and moving averages. The rating helps traders find stocks with strong price action.",
    sections: [
      { heading: "What the Technical Rating Considers", items: [["Trend", "Whether the price is above key moving averages and forming higher highs."], ["Momentum", "Indicators such as RSI and MACD that measure the strength of the move."], ["Volume", "Whether trading activity supports the price trend."]] },
      { heading: "How to Use This List", body: "Technical ratings are best suited to short- and medium-term trading. Combine them with support and resistance levels and a clear stop-loss, as technical signals can change quickly." }
    ],
    faqs: [["What is a technical rating?", "It is a score based on price trend, momentum and volume indicators."], ["How often does the technical rating change?", "It can change daily as prices and indicators move."], ["Can I rely only on technical ratings?", "It is better to combine technical signals with company news, fundamentals and risk management."], ["Why do I need to sign in?", "Rating lists are available to signed-in EquityPandit users."]]
  },
  "gap-up-stocks": {
    title: "Understanding Gap Up Stocks",
    intro: "A gap up happens when a stock opens noticeably higher than its previous day's close, leaving a price gap on the chart. Gaps usually follow overnight news, results or strong global cues.",
    sections: [
      { heading: "Why Stocks Gap Up", items: [["Company news", "Results, orders, approvals or deals announced after market hours."], ["Market cues", "Strong global markets or positive economic data."], ["Demand imbalance", "More buy orders than sell orders at the open."]] },
      { heading: "Filled and Unfilled Gaps", body: "This list shows unfilled gaps, where the price has not yet fallen back to the previous close. An unfilled gap can act as support, while a filled gap may show the early strength has faded." }
    ],
    faqs: [["What is a gap up?", "It is when a stock opens at a price higher than its previous day's closing price."], ["Do gap ups always keep rising?", "No. Some gaps get filled as early buyers book profits, so watch price action after the open."], ["What is an unfilled gap?", "It is a gap where the price has not returned to the previous close since the stock opened."], ["Why do I need to sign in?", "Gap lists are available to signed-in EquityPandit users."]]
  },
  "gap-down-stocks": {
    title: "Understanding Gap Down Stocks",
    intro: "A gap down happens when a stock opens noticeably lower than its previous day's close, leaving a price gap on the chart. Gaps usually follow overnight negative news, weak results or poor global cues.",
    sections: [
      { heading: "Why Stocks Gap Down", items: [["Company news", "Weak results, downgrades or negative announcements after market hours."], ["Market cues", "Weak global markets or disappointing economic data."], ["Supply imbalance", "More sell orders than buy orders at the open."]] },
      { heading: "Filled and Unfilled Gaps", body: "This list shows unfilled gaps, where the price has not yet risen back to the previous close. An unfilled gap down can act as resistance, while a filled gap may show the selling has eased." }
    ],
    faqs: [["What is a gap down?", "It is when a stock opens at a price lower than its previous day's closing price."], ["Do gap downs always keep falling?", "No. Some gaps get filled as buyers step in, so watch price action after the open."], ["What is an unfilled gap?", "It is a gap where the price has not returned to the previous close since the stock opened."], ["Why do I need to sign in?", "Gap lists are available to signed-in EquityPandit users."]]
  }
};

export function getMarketScanContent(slug) {
  return pageContent[slug] || null;
}
