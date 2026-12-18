// Include finished sections in the server HTML. Pass outstanding promises to
// React so hydration can use their results without starting the requests again.
export async function loadHomeSections(load) {
  const news = load("market-news");
  const ready = {};
  const pending = {};
  for (const section of [
    "market-indices",
    "gift-nifty",
    "market-breadth",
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
