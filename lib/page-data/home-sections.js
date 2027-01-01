// Only send the three counts to the dashboard. Missing prices are not flat trades.
export function summarizeMarketBreadth(rows) {
  const counts = { advances: 0, declines: 0, unchanged: 0 };
  for (const stock of rows ?? []) {
    const change = stock?.change ?? stock?.percent;
    if (!Number.isFinite(change)) continue;
    if (change > 0) counts.advances++;
    else if (change < 0) counts.declines++;
    else counts.unchanged++;
  }
  return counts.advances + counts.declines + counts.unchanged ? counts : null;
}

// Start every feed during the request. A slow feed only delays its own section.
export function loadHomeSections(load) {
  const pending = {};
  for (const section of [
    "market-news",
    "market-indices",
    "market-breadth",
    "gift-nifty",
    "market-live",
    "market-action-tabs",
    "advance-decline",
    "ipo",
    "must-reads",
    "index-charts",
  ]) {
    pending[section] = load(section).catch(() => null);
  }
  return pending;
}
