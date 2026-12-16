import "server-only";

import { EP_ORIGIN, EPTOKEN, apiUrl } from "../../server-api-config";
import { requestJson } from "../../api/request-manager.mjs";

export function epUrl(path, params = {}) {
  const url = new URL(apiUrl(EP_ORIGIN, path));

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  });

  return url.toString();
}

export async function fetchEpJson(
  path,
  { headers = {}, params, timeoutMs = 8000 } = {},
) {
  try {
    const url = epUrl(path, params);

    return await requestJson("ep", url, {
      headers: { Accept: "application/json", Authorization: `Bearer ${EPTOKEN}`, ...headers }, timeoutMs, share: Object.keys(headers).length === 0,
    });
  } catch {
    return null;
  }
}
