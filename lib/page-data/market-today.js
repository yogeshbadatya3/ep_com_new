import "server-only";

import {
  getAdvanceDecline,
  getIndianIndices,
  getWorldIndices,
  normalizeBreadth,
  normalizeWorldIndex,
  selectMajorIndices,
  summarizeBreadth,
} from "../services/indices";
import {
  get52WeekHigh,
  get52WeekLow,
  getMostActive,
  getTopGainers,
  getTopLosers,
  normalizeMover,
  normalizeRange,
  getMarketScanRows,
  normalizeMarketScan,
} from "../services/screeners";

export const marketTodayRevalidate = 0;

const SECONDARY_TIMEOUT_MS = 5000;

export async function getMarketTodayData() {
  const [indexRows, nseBreadthRows] = await resolveRows([
    () =>
      getIndianIndices({
        revalidate: 0,
        timeoutMs: SECONDARY_TIMEOUT_MS,
      }),
    () =>
      getAdvanceDecline("NSE", {
        revalidate: 0,
        timeoutMs: SECONDARY_TIMEOUT_MS,
      }),
  ]);

  return buildMarketTodayData({
    indexRows,
    nseBreadthRows,
  });
}

const moverOptions = { limit: 5, revalidate: 0, timeoutMs: SECONDARY_TIMEOUT_MS };
const scanOptions = { revalidate: 0, timeoutMs: SECONDARY_TIMEOUT_MS };
const moverRequests = {
  gainers: () => getTopGainers(moverOptions),
  losers: () => getTopLosers(moverOptions),
  "most-active": () => getMostActive(moverOptions),
  "week-high": () => get52WeekHigh(moverOptions),
  "week-low": () => get52WeekLow(moverOptions),
  world: () => getWorldIndices(scanOptions),
  fundamental: () => getMarketScanRows("fundamental", { indexId: 41356 }, scanOptions),
  technical: () => getMarketScanRows("technical", { indexId: 41356 }, scanOptions),
};

// Include the first tab of the Top Rating table in the initial page payload,
// so it can render as soon as the Market Today data request completes.
const visibleSections = ["gainers", "world", "technical", "fundamental"];

export async function getMarketTodayMoversData(section = "all") {
  // Keep the full response for callers without a section.
  let keys;
  if (section === "all") keys = Object.keys(moverRequests);
  else if (section === "initial") keys = visibleSections;
  else if (Object.hasOwn(moverRequests, section)) keys = [section];
  else return null;

  const rows = await resolveRows(keys.map((key) => moverRequests[key]));
  const byKey = Object.fromEntries(keys.map((key, i) => [key, rows[i]]));
  const normalized = (key, normalize) =>
    (byKey[key] || []).map(normalize).filter(Boolean);

  return {
    movers: {
      gainers: normalized("gainers", normalizeMover),
      losers: normalized("losers", normalizeMover),
      mostActive: normalized("most-active", normalizeMover),
    },
    ranges: {
      weekHigh: normalized("week-high", (row) => normalizeRange(row, "high", "52W High")),
      weekLow: normalized("week-low", (row) => normalizeRange(row, "low", "52W Low")),
    },
    world: normalized("world", normalizeWorldIndex).slice(0, 12),
    scans: {
      fundamental: normalized("fundamental", normalizeMarketScan).slice(0, 5),
      technical: normalized("technical", normalizeMarketScan).slice(0, 5),
    },
  };
}

function buildMarketTodayData({ indexRows = [], nseBreadthRows = [] }) {
  // getIndianIndices already normalizes the provider rows.
  const indices = indexRows;
  const nseBreadth = nseBreadthRows.map(normalizeBreadth).filter(Boolean);

  const data = {
    majorIndices: selectMajorIndices(indices),
    breadth: {
      nse: summarizeBreadth(nseBreadth, "NSE"),
      bse: summarizeBreadth([], "BSE"),
      nseRows: nseBreadth,
      bseRows: [],
    },
    movers: {
      gainers: [],
      losers: [],
      mostActive: [],
    },
    ranges: {
      weekHigh: [],
      weekLow: [],
      allHigh: [],
      allLow: [],
    },
    demand: {
      buyers: [],
      sellers: [],
    },
    performance: {
      outperformers: [],
      underperformers: [],
    },
    world: [],
  };

  return {
    ...data,
    updatedAt: latestUpdatedAt(data),
  };
}

const marketScanDefinitions = [
    ["gap", { gapType: "gapUp", gapStatus: "unfilled" }],
    ["morning", { type: "bullish" }],
    ["circuit", { performersType: "upper" }],
    ["performance", { performersType: "out", duration: "1month" }],
    ["trend", { upDownTrendType: "up_trend" }],
    ["near52", { hLType: "high" }],
    ["fundamental", { indexId: 41356 }],
    ["technical", { indexId: 41356 }],
];

export async function getMarketScanData({ scans } = {}) {
  const scanSet = Array.isArray(scans) && scans.length ? new Set(scans) : null;
  const definitions = scanSet
    ? marketScanDefinitions.filter(([scan]) => scanSet.has(scan))
    : marketScanDefinitions;

  const results = await resolveRows(
    definitions.map(([scan, filters]) =>
      () =>
        getMarketScanRows(scan, filters, {
          timeoutMs: SECONDARY_TIMEOUT_MS,
          revalidate: 0,
        }),
    ),
  );

  return Object.fromEntries(
    definitions.map(([scan], index) => [
      scan,
      results[index].map(normalizeMarketScan).filter(Boolean).slice(0, 5),
    ]),
  );
}

async function resolveRows(requests) {
  return Promise.all(
    requests.map(async (request) => {
      try {
        const rows = await request();
        return Array.isArray(rows) ? rows : [];
      } catch {
        return [];
      }
    }),
  );
}

function latestUpdatedAt(data) {
  const dates = [
    data.majorIndices,
    data.breadth.nseRows,
    data.breadth.bseRows,
    data.movers.gainers,
    data.movers.losers,
    data.movers.mostActive,
    data.ranges.weekHigh,
    data.ranges.weekLow,
    data.ranges.allHigh,
    data.ranges.allLow,
    data.demand.buyers,
    data.demand.sellers,
    data.performance.outperformers,
    data.performance.underperformers,
    data.world,
  ]
    .flat()
    .map((row) => row?.updatedAt)
    .filter(Boolean)
    .map((value) => new Date(value))
    .filter((date) => !Number.isNaN(date.valueOf()));

  if (!dates.length) {
    return null;
  }

  return new Date(Math.max(...dates.map((date) => date.valueOf()))).toISOString();
}
