import { NextResponse } from "next/server";
import {
  getKeyFinancialRatios,
  historicalDataCacheHeaders,
} from "../../../../lib/services/stocks";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const coCode = searchParams.get("coCode");
  const type = searchParams.get("type") || "S";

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
    const data = await getKeyFinancialRatios(coCode, type);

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
