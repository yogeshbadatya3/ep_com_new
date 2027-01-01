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

// Include finished sections in the server HTML. Pass outstanding promises to
// React so hydration can use their results without starting the requests again.
export async function loadHomeSections(load) {
  const news = load("market-news");
  const ready = {};
  const pending = {};
  for (const section of [
    "market-indices",
    "market-breadth",
    "gift-nifty",
    "market-action-tabs",
    "market-live",
    "ipo",
    "must-reads",
  ]) {
    pending[section] = load(section)
      .catch(() => null)
      .then((value) => {
        ready[section] = value;
        delete pending[section];
        return value;
      });
  }

  const posts = await news;
  // Snapshot both maps before any more promises settle.
  return { posts, ready: { ...ready }, pending: { ...pending } };
}
