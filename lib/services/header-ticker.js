import "server-only";

import { getMostActive } from "./screeners";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function normalizeMostActiveTickerRow(row) {
  const symbol = String(
    row?.symbol ?? row?.Symbol ?? row?.ticker ?? row?.Ticker ?? "",
  ).trim();

  if (!symbol) return null;

  return {
    symbol,
    price: toNumber(
      row?.close_price ?? row?.Close_price ?? row?.Price ?? row?.price,
    ),
    change: toNumber(
      row?.perchg ??
        row?.PerChg ??
        row?.pChange ??
        row?.PChange ??
        row?.ChangePercent ??
        row?.change,
    ),
  };
}

export async function getHeaderTickerQuotes() {
  const rows = await getMostActive({
    exchange: "nse",
    index: "nifty",
    limit: 10,
    mode: "value",
    // revalidate: 60,
    timeoutMs: 8000,
  });

  return rows.map(normalizeMostActiveTickerRow).filter(Boolean);
}
