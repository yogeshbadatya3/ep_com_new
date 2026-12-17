import { NextResponse } from "next/server";
import { getMarketTodayMoversData } from "../../../../lib/page-data/market-today";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request) {
  try {
    const section = new URL(request.url).searchParams.get("section") ?? "all";
    const data = await getMarketTodayMoversData(section);
    if (!data) {
      return NextResponse.json({ error: "Unknown market section" }, { status: 400 });
    }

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
