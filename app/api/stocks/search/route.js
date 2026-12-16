import { NextResponse } from "next/server";
import {
  getHistoricalDataSlug,
  getMarketStocks,
} from "../../../../lib/services/stocks";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request) {
  const query = request.nextUrl.searchParams.get("q")?.trim() || "";

  if (query.length < 2) {
    return NextResponse.json(
      { data: [] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const response = await getMarketStocks({
      search: query,
      perPage: 10,
      currentPage: 1,
      timeoutMs: 8000,
    });
    const results = Array.isArray(response)
      ? response
      : Array.isArray(response?.data)
        ? response.data
        : [];

    return NextResponse.json(
      { data: results.slice(0, 10).map(normalizeSearchResult) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { data: [] },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}

function normalizeSearchResult(item, index) {
  const name = item?.coName || item?.symbol || "";
  const symbol = item?.symbol || "";
  const coCode = item?.coCode || "";
  const slug = getHistoricalDataSlug(name);

  return {
    id: coCode ? `${coCode}-${symbol}` : `${slug}-${index}`,
    name,
    symbol,
    coCode,
    slug,
    href: symbol ? `/share-price/${symbol.toLowerCase()}` : "/screener",
  };
}
