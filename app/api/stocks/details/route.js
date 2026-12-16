import { NextResponse } from "next/server";
import {
  getStockQuote,
  historicalDataCacheHeaders,
} from "../../../../lib/services/stocks";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const coCode = searchParams.get("coCode");
  const exchange = searchParams.get("exchange") || "nse";

  if (!coCode) {
    return NextResponse.json(
      {
        data: null,
        message: "Company code is required",
      },
      {
        status: 400,
      },
    );
  }

  try {
    const data = await getStockQuote(coCode, exchange);

    return NextResponse.json(
      { data },
      {
        headers: historicalDataCacheHeaders(),
      },
    );
  } catch {
    return NextResponse.json(
      { data: null },
      {
        status: 503,
        headers: historicalDataCacheHeaders(),
      },
    );
  }
}
