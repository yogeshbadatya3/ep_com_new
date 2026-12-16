import "server-only";

import { apiUrl, CMOTS_ORIGIN } from "../server-api-config";
import { requestJson } from "../api/request-manager.mjs";
import { cmotsHeaders, fetchCmotsRows } from "./clients/cmots-client";

const DEFAULT_TIMEOUT_MS = 8000;
export const NOT_ANNOUNCED = "Not announced";
export const IPO_PAGE_SIZES = [9];

export function hasIpoValue(value) {
  return (
    value !== null &&
    value !== undefined &&
    !["", "-", "—", "n/a", "null", "undefined"].includes(
      String(value).trim().toLowerCase()
    )
  );
}

export function formatIpoDate(value) {
  if (!hasIpoValue(value)) {
    return NOT_ANNOUNCED;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? NOT_ANNOUNCED
    : new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(date);
}

export function formatIpoNumber(value, suffix = "", prefix = "") {
  const number = Number(value);

  if (!Number.isFinite(number) || number <= 0) {
    return NOT_ANNOUNCED;
  }

  return `${prefix}${new Intl.NumberFormat("en-IN").format(
    number
  )}${suffix}`;
}

export function formatIpoPriceBand(low, high) {
  const lowNumber = Number(low);
  const highNumber = Number(high);

  const hasLow =
    Number.isFinite(lowNumber) && lowNumber > 0;

  const hasHigh =
    Number.isFinite(highNumber) && highNumber > 0;

  if (hasLow && hasHigh) {
    const lower = formatIpoNumber(lowNumber, "", "₹");
    const upper = formatIpoNumber(highNumber, "", "₹");

    return lowNumber === highNumber
      ? lower
      : `${lower} – ${upper}`;
  }

  if (hasLow) {
    return formatIpoNumber(lowNumber, "", "₹");
  }

  if (hasHigh) {
    return formatIpoNumber(highNumber, "", "₹");
  }

  return NOT_ANNOUNCED;
}

export function getIpoPagination(params = {}, totalRecords = 0) {
  const perPage = 9;

  const totalPages = Math.max(
    1,
    Math.ceil(totalRecords / perPage)
  );

  const requested = Number(params.page);

  const page =
    Number.isSafeInteger(requested) && requested > 0
      ? Math.min(requested, totalPages)
      : 1;

  return {
    page,
    perPage,
    totalPages,
    totalRecords,
  };
}

export function getIpoPageHref(type, page = 1, perPage = 9) {
  const params = new URLSearchParams();

  if (page > 1) {
    params.set("page", String(page));
  }

  if (perPage !== 9) {
    params.set("perPage", String(perPage));
  }

  const query = params.toString();

  return `/ipo/${type}${query ? `?${query}` : ""}`;
}


export function getIpoCompanyName(item) {
  return (
    item?.lname ||
    item?.LNAME ||
    item?.Lname ||
    ""
  );
}

export function getIpoSlug(companyName) {
  const base = String(companyName ?? "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/\b(limited|ltd|private|pvt)\b/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-+/g, "-");

  return `${base}-ipo`;
}

export function getOpenIpos(options) {
  return fetchIpoRows("OpenIssues/-/-/200", options);
}

export function getUpcomingIpos(options) {
  return fetchIpoRows("forthcomingipo/-/-/200", options);
}

export function getClosedIpos(options) {
  return fetchIpoRows("ClosedIssues/-/-/250/-/-", options);
}

export function getIpoListing(endpoint, options) {
  return fetchIpoRows(endpoint, options);
}

export function getIpoSynopsis(coCode, options) {
  return fetchIpoSingleRow(
    `IPOSynopsis/${encodeURIComponent(coCode)}`,
    options
  );
}

export function getNewListings(options) {
  return fetchIpoRows("Newlisting/bse/10", options);
}

export function getIpoPerformance(options) {
  return fetchIpoRows("IPOPerformance/bse", options);
}

export function getBasisOfAllotment(options) {
  return fetchIpoRows("BasisOfAllotment", options);
}

export function upstreamHeaders() {
  return cmotsHeaders();
}

export async function fetchIpoRows(
  pathOrUrl,
  { timeoutMs = DEFAULT_TIMEOUT_MS } = {}
) {
  const value = String(pathOrUrl || "").trim();

  if (!value) {
    return [];
  }

  if (!isAbsoluteUrl(value)) {
    return fetchCmotsRows(value, {
      timeoutMs,
    });
  }

  const json = await fetchIpoJson(value, timeoutMs);

  if (Array.isArray(json)) {
    return json;
  }

  return Array.isArray(json?.data) ? json.data : [];
}

async function fetchIpoSingleRow(path, options) {
  const rows = await fetchIpoRows(path, options);
  return rows[0] ?? null;
}

async function fetchIpoJson(url, timeoutMs) {
  try {
    return await requestJson("ipo", url, { headers: upstreamHeaders(), timeoutMs, share: true });
  } catch {
    return null;
  }
}

function isAbsoluteUrl(value) {
  return /^https?:\/\//i.test(value);
}


export function ipoEndpoint(path) {
  return apiUrl(CMOTS_ORIGIN, path);
}

export function ipoCacheHeaders() {
  return {
    "Cache-Control": "no-store",
  };
}
