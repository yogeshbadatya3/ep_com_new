import "server-only";

import { ACCORD_ORIGIN, ACCORDTOKEN, apiUrl } from "../../server-api-config";
import { requestJson } from "../../api/request-manager.mjs";

export function accordUrl(path, params = {}) {
  const url = new URL(apiUrl(ACCORD_ORIGIN, path));

  Object.entries({ ...params, token: ACCORDTOKEN }).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  });

  return url.toString();
}

export async function fetchAccordJson(
  path,
  { params, timeoutMs = 8000 } = {},
) {
  try {
    return await requestJson("accord", accordUrl(path, params), {
      headers: { Accept: "application/json" }, timeoutMs, share: true,
    });
  } catch {
    return null;
  }
}
