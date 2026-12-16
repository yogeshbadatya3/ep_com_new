import { NextResponse } from "next/server";
import {
  getHistoricalData,
  historicalDataCacheHeaders,
} from "../../../../lib/services/stocks";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const coCode = searchParams.get("coCode");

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
    const data = await getHistoricalData(coCode);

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
