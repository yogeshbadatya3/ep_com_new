import "server-only";

import { fetchEpJson } from "./clients/ep-origin-client";

export async function getVotingViewShowFlag({ timeoutMs = 8000 } = {}) {
  const config = await fetchEpJson("config", { timeoutMs });
  const payload = config?.data ?? config;
  return payload?.voting_view_show_flag === true;
}