import { titleFromSlug } from "./routes";

export function getBreadcrumbs(path) {
  const parts = path === "/" ? [] : path.replace(/^\/|\/$/g, "").split("/");
  const crumbs = [{ label: "Home", href: "/" }];

  parts.forEach((part, index) => {
    crumbs.push({
      label: titleFromSlug(part),
      href: `/${parts.slice(0, index + 1).join("/")}`
    });
  });

  return crumbs;
}

export function getRouteTables(route) {
  if (route.group === "market" || route.group === "home") {
    return [];
  }

  if (route.group === "prediction" || route.group === "indices") {
    return [
      {
        title: "Index Levels",
        columns: ["Level", "Value", "View", "Action"],
        rows: [
          ["Support 1", "24,650", "Demand zone", "Watch reversal"],
          ["Resistance 1", "24,950", "Supply zone", "Book partials"],
          ["Trend", "Bullish above 24,700", "Momentum active", "Hold with stop"]
        ]
      }
    ];
  }

  if (route.group === "ipo") {
    return [
      {
        title: "IPO Sample Data",
        columns: ["Company", "Status", "Price Band", "Lot Size"],
        rows: [
          ["Tata Capital", "Upcoming", "To be announced", "To be announced"],
          ["NSDL", "Open", "Rs 760 - 800", "18 shares"],
          ["Boat", "Closed", "Rs 280 - 300", "50 shares"]
        ]
      }
    ];
  }

  if (route.group === "stock" || route.group === "corporate") {
    return [
      {
        title: "Stock Snapshot",
        columns: ["Metric", "Value", "Notes", "Signal"],
        rows: [
          ["Last Price", "Rs 2,845.40", "Delayed sample", "Neutral"],
          ["Day Range", "Rs 2,810 - 2,872", "Intraday band", "Stable"],
          ["Volume", "42.8L", "Above 20-day average", "Active"]
        ]
      }
    ];
  }

  if (route.group === "news") {
    return [
      {
        title: "Latest Stories",
        columns: ["Headline", "Category", "Published", "Status"],
        rows: [
          ["Markets trade firm as IT and banks gain", "Markets", "Today", "Published"],
          ["Rupee opens steady against dollar", "Economy", "Today", "Published"],
          ["Large-cap stocks lead early breadth", "Stocks", "Today", "Draft sample"]
        ]
      }
    ];
  }

  if (route.group === "screener" || route.group === "scans") {
    return [];
  }

  if (route.group === "user") {
    return [
      {
        title: "Account Module",
        columns: ["Area", "State", "Visibility", "Notes"],
        rows: [
          ["Profile", "Ready", "Private", "Noindex route"],
          ["Watchlist", "Ready", "Private", "User specific"],
          ["Portfolio", "Ready", "Private", "Requires auth data"]
        ]
      }
    ];
  }

  return [];
}

export function getRouteSummary(group) {
  const summaries = {
    home: ["Market overview", "Research discovery", "Internal route hub"],
    market: ["Live index cards", "Institutional data", "Market breadth"],
    prediction: ["Support and resistance", "Trend bias", "Analyst notes"],
    corporate: ["Dividend events", "Results calendar", "Split and bonus actions"],
    ipo: ["Open IPOs", "Upcoming issues", "Allotment and listing status"],
    stock: ["Quote header", "Historical data", "Weekly outlook"],
    indices: ["Index levels", "Constituents", "Sector breadth"],
    news: ["Category feed", "Article schema", "Related market links"],
    options: ["Payoff profile", "Risk notes", "Strategy examples"],
    screener: ["Reusable filters", "Sortable results", "SEO intro copy"],
    scans: ["Indicator signal", "Matched stocks", "Technical explanation"],
    user: ["Private dashboard", "Preferences", "Watchlist and portfolio"]
  };

  return summaries[group];
}
