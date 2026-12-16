import { NextResponse } from "next/server";
import { getFiiDiiActivity } from "../../../lib/services/fii-dii";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const VALID_TYPES = new Set(["cash", "fno", "sebi"]);

function noStoreJson(body, init = {}) {
  const response = NextResponse.json(body, init);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function getDefaultPeriod() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  return {
    year: parts.find((part) => part.type === "year")?.value,
    month: parts.find((part) => part.type === "month")?.value,
  };
}

function normalizePeriod({ year, month } = {}) {
  const fallback = getDefaultPeriod();
  const safeYear = Number(year) || Number(fallback.year);
  const safeMonth = Math.min(
    Math.max(Number(month) || Number(fallback.month), 1),
    12,
  );

  return {
    year: String(safeYear),
    month: String(safeMonth).padStart(2, "0"),
  };
}

function hasUsableRows(rows) {
  return (
    Array.isArray(rows) &&
    rows.some((row) => row?.date && row.date !== "Month till date")
  );
}

function getLatestPeriod(rows) {
  if (!Array.isArray(rows)) {
    return null;
  }

  const latestDate = rows
    .map((row) => String(row?.date ?? ""))
    .filter((date) => /^\d{4}-\d{2}/.test(date))
    .sort()
    .at(-1);

  if (!latestDate) {
    return null;
  }

  return { year: latestDate.slice(0, 4), month: latestDate.slice(5, 7) };
}

function isPeriodBefore(period, otherPeriod) {
  return `${period.year}-${period.month}` < `${otherPeriod.year}-${otherPeriod.month}`;
}

async function getFiiDiiWithFallback({ year, month, type }) {
  const requestedPeriod = normalizePeriod({ year, month });
  const requestOptions = { type, revalidate: 0, timeoutMs: 8000 };
  const requestedRows = await getFiiDiiActivity({
    ...requestedPeriod,
    ...requestOptions,
  });

  if (hasUsableRows(requestedRows)) {
    return { rows: requestedRows, period: requestedPeriod, requestedPeriod };
  }

  // Without year/month the API returns every row, so it tells us the latest month
  // that has data. Its "Month till date" row is an all-time total, so that month
  // is fetched again to get the right summary.
  const latestPeriod = getLatestPeriod(await getFiiDiiActivity(requestOptions));

  if (latestPeriod && isPeriodBefore(latestPeriod, requestedPeriod)) {
    const latestRows = await getFiiDiiActivity({
      ...latestPeriod,
      ...requestOptions,
    });

    if (hasUsableRows(latestRows)) {
      return { rows: latestRows, period: latestPeriod, requestedPeriod };
    }
  }

  return {
    rows: [],
    period: requestedPeriod,
    requestedPeriod,
  };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "cash";

  if (!VALID_TYPES.has(type)) {
    return noStoreJson(
      {
        error: "Invalid FII/DII type. Use cash, fno, or sebi.",
      },
      { status: 400 },
    );
  }

  try {
    const data = await getFiiDiiWithFallback({
      year: searchParams.get("year"),
      month: searchParams.get("month"),
      type,
    });

    return noStoreJson({
      type,
      ...data,
    });
  } catch (error) {
    return noStoreJson(
      {
        error: error?.message || "Unable to load FII/DII data.",
      },
      { status: 500 },
    );
  }
}
