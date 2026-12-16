import { NextResponse } from "next/server";
import {
  getPriceChartDataByPeriod,
  historicalDataCacheHeaders,
} from "../../../../lib/services/stocks";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const coCode = searchParams.get("coCode");
  const exchange = searchParams.get("exchange") || "nse";
  const period = searchParams.get("period") || "5";

  if (!coCode) {
    return NextResponse.json(
      {
        data: [],
        message: "Company code is required",
      },
      {
        status: 400,
      },
    );
  }

  try {
    const data = await getPriceChartDataByPeriod(coCode, exchange, period);

    return NextResponse.json(
      { data },
      {
        headers: historicalDataCacheHeaders(),
      },
    );
  } catch {
    return NextResponse.json(
      { data: [] },
      {
        status: 503,
        headers: historicalDataCacheHeaders(),
      },
    );
  }
}
