import "server-only";

import {
  getAdvanceDecline,
  getIndianIndices,
  getWorldIndices,
  normalizeBreadth,
  normalizeIndex,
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

export const marketTodayRevalidate = 60;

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

export async function getMarketTodayMoversData() {
  const [
    gainerRows,
    loserRows,
    mostActiveRows,
    weekHighRows,
    weekLowRows,
    worldRows,
    fundamentalRows,
    technicalRows,
  ] = await resolveRows([
    () =>
      getTopGainers({
        limit: 5,
        revalidate: 0,
        timeoutMs: SECONDARY_TIMEOUT_MS,
      }),
    () =>
      getTopLosers({
        limit: 5,
        revalidate: 0,
        timeoutMs: SECONDARY_TIMEOUT_MS,
      }),
    () =>
      getMostActive({
        limit: 5,
        revalidate: 0,
        timeoutMs: SECONDARY_TIMEOUT_MS,
      }),
    () =>
      get52WeekHigh({
        limit: 5,
        revalidate: 0,
        timeoutMs: SECONDARY_TIMEOUT_MS,
      }),
    () =>
      get52WeekLow({
        limit: 5,
        revalidate: 0,
        timeoutMs: SECONDARY_TIMEOUT_MS,
      }),
    () => getWorldIndices({ revalidate: 0, timeoutMs: SECONDARY_TIMEOUT_MS }),
    () =>
      getMarketScanRows(
        "fundamental",
        { indexId: 26753 },
        {
          timeoutMs: SECONDARY_TIMEOUT_MS,
          revalidate: 0,
        },
      ),
    () =>
      getMarketScanRows(
        "technical",
        { indexId: 26753 },
        {
          timeoutMs: SECONDARY_TIMEOUT_MS,
          revalidate: 0,
        },
      ),
  ]);

  const world = worldRows.map(normalizeWorldIndex).filter(Boolean);

  return {
    movers: {
      gainers: gainerRows.map(normalizeMover).filter(Boolean),
      losers: loserRows.map(normalizeMover).filter(Boolean),
      mostActive: mostActiveRows.map(normalizeMover).filter(Boolean),
    },
    ranges: {
      weekHigh: weekHighRows
        .map((row) => normalizeRange(row, "high", "52W High"))
        .filter(Boolean),
      weekLow: weekLowRows
        .map((row) => normalizeRange(row, "low", "52W Low"))
        .filter(Boolean),
    },
    world: world.slice(0, 12),
    scans: {
      fundamental: fundamentalRows
        .map(normalizeMarketScan)
        .filter(Boolean)
        .slice(0, 5),
      technical: technicalRows
        .map(normalizeMarketScan)
        .filter(Boolean)
        .slice(0, 5),
    },
  };
}

function buildMarketTodayData({ indexRows = [], nseBreadthRows = [] }) {
  const indices = indexRows.map(normalizeIndex).filter(Boolean);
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
    ["fundamental", { indexId: 26753 }],
    ["technical", { indexId: 26753 }],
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
