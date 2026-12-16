import "server-only";

import { fetchAccordJson } from "./clients/accord-client";
import { fetchCmotsJson } from "./clients/cmots-client";

const GIFT_NIFTY_REVALIDATE_SECONDS = 60;
const NIFTY_FUTURE_REVALIDATE_SECONDS = 60;

export async function getGiftNiftyQuote(
  revalidate = GIFT_NIFTY_REVALIDATE_SECONDS,
  timeoutMs = 8000,
) {
  const json = await fetchCmotsJson("LatestValue-GIFT-Nifty", {
    revalidate,
    timeoutMs,
  });

  return json?.success && Array.isArray(json.data) ? json.data[0] ?? null : null;
}

export async function getNiftyFutureQuote(
  revalidate = NIFTY_FUTURE_REVALIDATE_SECONDS,
) {
  const expiryData = await fetchAccordJson("GetExpiryDate", {
    params: {
      InstName: "FUTIDX",
      Symbol: "NIFTY",
    },
    revalidate,
  });

  const expDate = getExpiryDate(expiryData?.Table);

  if (!expDate) {
    return null;
  }

  const quoteData = await fetchAccordJson("GetQuotes", {
    params: {
      InstName: "FUTIDX",
      Symbol: "NIFTY",
      ExpDate: expDate,
      OptType: "",
      StkPrice: "",
    },
    revalidate,
  });

  return quoteData?.Table?.[0] ?? null;
}

function getExpiryDate(rows) {
  if (!Array.isArray(rows) || !rows.length) {
    return null;
  }

  const first =
    rows[0]?.expdate1 ??
    rows[0]?.ExpDate ??
    rows[0]?.EXPDATE ??
    rows[0]?.ExpiryDate;

  const second =
    rows[1]?.expdate1 ??
    rows[1]?.ExpDate ??
    rows[1]?.EXPDATE ??
    rows[1]?.ExpiryDate;

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const value = (type) =>
    Number(parts.find((part) => part.type === type)?.value);
  const today = `${value("year")}.${String(value("month")).padStart(
    2,
    "0",
  )}.${String(value("day")).padStart(2, "0")}`;
  const afterClose =
    value("hour") > 15 || (value("hour") === 15 && value("minute") > 30);

  return first === today && afterClose && second ? second : first ?? null;
}
