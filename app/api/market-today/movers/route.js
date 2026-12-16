import { NextResponse } from "next/server";
import { getMarketTodayMoversData } from "../../../../lib/page-data/market-today";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const data = await getMarketTodayMoversData();

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      {
        data: {
          movers: { gainers: [], losers: [], mostActive: [] },
          ranges: { weekHigh: [], weekLow: [] },
          world: [],
          scans: { fundamental: [], technical: [] },
        },
      },
      { status: 503 },
    );
  }
}
