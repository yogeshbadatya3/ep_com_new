import "server-only";

import { apiUrl, UNICORN_V1_ORIGIN } from "../../server-api-config";
import { requestJson } from "../../api/request-manager.mjs";
import { extractRows } from "./cmots-client";

export function equitypanditHeaders(referer = "https://www.equitypandit.com/") {
  return {
    Accept: "application/json",
    Origin: "https://www.equitypandit.com",
    Referer: referer,
  };
}

export function equitypanditUrl(path) {
  return apiUrl(UNICORN_V1_ORIGIN, path);
}

export async function fetchEquitypanditJson(
  path,
  { headers = {}, params, timeoutMs = 8000 } = {},
) {
  try {
    const url = new URL(equitypanditUrl(path));

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          url.searchParams.set(key, String(value));
        }
      });
    }

    return await requestJson("equitypandit", url, {
      headers: { ...equitypanditHeaders(), ...headers }, timeoutMs, share: Object.keys(headers).length === 0,
    });
  } catch {
    return null;
  }
}

export async function fetchEquitypanditRows(path, options) {
  const payload = await fetchEquitypanditJson(path, options);
  return extractRows(payload);
}
