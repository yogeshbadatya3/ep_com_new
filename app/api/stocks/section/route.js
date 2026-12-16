import { NextResponse } from "next/server";
import {
  getBalanceSheet,
  getBoardOfDirectors,
  getCashFlow,
  getCompanyBackground,
  getCorporateActions,
  getEventCategoryCounts,
  getFundsHoldings,
  getProfitAndLoss,
  getQuarterlyResults,
  getShareHoldingPattern,
  getShareHoldingPatternSummary,
} from "../../../../lib/services/stocks";

export const dynamic = "force-dynamic";

// A slow or unavailable feed should not hide the other data for this tab.
async function loadRows(requests) {
  const entries = Object.entries(requests);
  const results = await Promise.allSettled(Object.values(requests));
  return Object.fromEntries(
    entries.map(([key], index) => [key, results[index].value ?? []]),
  );
}

function statement(load) {
  return (code) =>
    loadRows({ standalone: load(code, "S"), consolidated: load(code, "C") });
}

const sections = {
  "quarterly-results": statement((code, type) => getQuarterlyResults(code, 13, type)),
  "profit-loss": statement(getProfitAndLoss),
  "balance-sheet": statement(getBalanceSheet),
  "cash-flow": statement(getCashFlow),
  "share-holdings": (code) =>
    loadRows({
      shareholding: getShareHoldingPatternSummary(code),
      shareholdingPattern: getShareHoldingPattern(code),
    }),
  "mf-holdings": (code) => loadRows({ fundHoldings: getFundsHoldings(code, 10) }),
  "company-details": (code) =>
    loadRows({
      management: getBoardOfDirectors(code),
      companyBackground: getCompanyBackground(code),
    }),
  "corporate-actions": async (code, isin) => {
    const result = isin
      ? await getEventCategoryCounts({ isin, timeoutMs: 3000 }).catch(() => null)
      : null;
    if (result?.data?.length) return { categories: result.data };
    return loadRows({ fallbackRows: getCorporateActions(code, { timeoutMs: 8000 }) });
  },
};

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = Number(searchParams.get("coCode"));
  const section = searchParams.get("section");
  const isin = searchParams.get("isin") || "";
  if (
    !Number.isSafeInteger(code) ||
    code <= 0 ||
    !Object.hasOwn(sections, section) ||
    (isin && !/^[a-z0-9]{12}$/i.test(isin))
  ) {
    return NextResponse.json({ data: null }, { status: 400 });
  }

  try {
    const data = await sections[section](code, isin);
    return NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ data: null }, { status: 503 });
  }
}
