"use server";

import {
  getAnnouncements,
  getCorporateActionCalendar,
  getDeals,
  getDeliverables,
  getInsiderTrading,
  getStockMarketPrediction,
  getStockTechnicalScan,
} from "../../../../lib/services/stocks";

const STOCK_EVENT_TIMEOUT_MS = 8000;

// The two slowest share-price calls, loaded after the page so they do not
// hold back the server-rendered HTML. One action for both, since server
// actions from the browser run one at a time.
export async function getStockAnalysisAction({ coCode }) {
  if (!coCode) {
    return null;
  }

  const data = await settleRequests({
    technicalScan: getStockTechnicalScan(coCode),
    prediction: getStockMarketPrediction(coCode),
  });
  const graphData = Array.isArray(data.prediction?.graphData)
    ? data.prediction.graphData
    : [];

  return {
    technicalScan: data.technicalScan,
    zoneRows: graphData.map((row) => ({
      ...row,
      reversalPoint: data.prediction.reversalPoint,
    })),
  };
}

async function settleRequests(requests) {
  const entries = Object.entries(requests);
  const results = await Promise.allSettled(
    entries.map(([, request]) => request),
  );

  return entries.reduce((data, [key], index) => {
    const result = results[index];
    data[key] = result.status === "fulfilled" ? result.value : [];
    return data;
  }, {});
}

export async function getStockEventRowsAction({
  coCode,
  event,
  isin,
  limit = 10,
  page = 1,
}) {
  const resolvedLimit = Number(limit) || 10;
  const resolvedPage = Number(page) || 1;

  switch (event?.category) {
    case "corporate-actions":
      return getCorporateActionCalendar({
        corporateActionId: event.corporateActionId || undefined,
        isin,
        page: resolvedPage,
        limit: resolvedLimit,
        timeoutMs: STOCK_EVENT_TIMEOUT_MS,
      });
    case "announcements":
      return getAnnouncements({
        isin,
        page: resolvedPage,
        limit: resolvedLimit,
        type: event.announcementType || undefined,
        timeoutMs: STOCK_EVENT_TIMEOUT_MS,
      });
    case "insider-trading":
      return getInsiderTrading({
        isin,
        page: resolvedPage,
        limit: resolvedLimit,
        timeoutMs: STOCK_EVENT_TIMEOUT_MS,
      });
    case "block-bulk-deals":
      return getDeals({
        isin,
        kind: event.dealKind || "all",
        page: resolvedPage,
        limit: resolvedLimit,
        timeoutMs: STOCK_EVENT_TIMEOUT_MS,
      });
    case "deliverables":
      return getDeliverables({
        isin,
        page: resolvedPage,
        limit: resolvedLimit,
        timeoutMs: STOCK_EVENT_TIMEOUT_MS,
      });
    default:
      return { data: [], meta: null };
  }
}
