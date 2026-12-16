import "server-only";

import { apiUrl, CMOTS_ORIGIN } from "../../server-api-config";
import { requestJson } from "../../api/request-manager.mjs";

export function cmotsHeaders() {
  return {
    Accept: "application/json",
    Origin: "https://www.equitypandit.com",
    Referer: "https://www.equitypandit.com/",
  };
}

export function cmotsUrl(path) {
  return apiUrl(CMOTS_ORIGIN, path);
}

export async function fetchCmotsJson(
  path,
  { headers = {}, params, timeoutMs = 8000 } = {},
) {
  try {
    const url = new URL(cmotsUrl(path));

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          url.searchParams.set(key, String(value));
        }
      });
    }

    return await requestJson("cmots", url, {
      headers: { ...cmotsHeaders(), ...headers }, timeoutMs, share: Object.keys(headers).length === 0,
    });
  } catch {
    return null;
  }
}

export async function fetchCmotsRows(path, options) {
  const payload = await fetchCmotsJson(path, options);
  return extractRows(payload);
}

export function extractRows(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  if (Array.isArray(payload?.data?.dataList)) {
    return payload.data.dataList;
  }

  if (Array.isArray(payload?.data?.rows)) {
    return payload.data.rows;
  }

  return [];
}
