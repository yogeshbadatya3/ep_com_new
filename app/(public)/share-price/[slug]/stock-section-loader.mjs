export const SECTION_REQUEST_EVENT = "ep:stock-section";

const sections = [
  "quarterly-results",
  "profit-loss",
  "balance-sheet",
  "cash-flow",
  "share-holdings",
  "mf-holdings",
  "corporate-actions",
  "company-details",
];

// Keep background work limited so another click can start immediately.
const BACKGROUND_LIMIT = 2;

export function createStockSectionLoader(coCode, isin, onResult, request = fetch) {
  const controller = new AbortController();
  const started = new Set();
  const pending = new Set();
  let selected;

  function loadRemaining() {
    if (controller.signal.aborted || pending.has(selected)) return;
    for (const section of sections) {
      if (pending.size >= BACKGROUND_LIMIT) break;
      if (!started.has(section)) load(section, "low");
    }
  }

  async function load(section, priority) {
    started.add(section);
    pending.add(section);
    const params = new URLSearchParams({ coCode, section });
    if (section === "corporate-actions" && isin) params.set("isin", isin);

    let data = null;
    try {
      const response = await request(`/api/stocks/section?${params}`, {
        signal: controller.signal,
        priority,
        cache: "no-store",
      });
      if (response.ok) data = (await response.json()).data;
    } catch {
      // A failed section must not keep the remaining tabs waiting.
    }

    if (controller.signal.aborted) return;
    pending.delete(section);
    onResult(section, data);
    loadRemaining();
  }

  return {
    select(section) {
      if (!sections.includes(section)) return;
      selected = section;
      if (!started.has(section)) load(section, "high");
    },
    loadRemaining,
    dispose: () => controller.abort(),
  };
}
