import "server-only";

import { fetchEpJson } from "./clients/ep-origin-client";

export async function getMarketLive() {
  const response = await fetchEpJson("explore/market-live", {
    timeoutMs: 5000,
  });
  return response?.status === true && response?.data
    ? response.data
    : null;
}
