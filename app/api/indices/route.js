import { NextResponse } from "next/server";
import { getIndianIndices } from "../../../lib/services/indices";
import { historicalDataCacheHeaders } from "../../../lib/services/stocks";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getIndianIndices();

    return NextResponse.json(
      { data },
      {
        headers: historicalDataCacheHeaders(),
      },
    );
  } catch (error) {
    return NextResponse.json(
      { data: null, error: String(error) },
      {
        status: 503,
        headers: historicalDataCacheHeaders(),
      },
    );
  }
}
