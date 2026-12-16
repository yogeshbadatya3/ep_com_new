import { NextResponse } from "next/server";
import { getIndexChartData } from "../../../../lib/services/indices";

export const dynamic = "force-dynamic";

const allowedDays = new Set([1, 5, 22, 66, 252, 1260]);

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const coCode = searchParams.get("coCode");
  const exchange = searchParams.get("exchange") || "nse";
  const requestedDays = Number.parseInt(searchParams.get("days") || "22", 10);
  const days = allowedDays.has(requestedDays) ? requestedDays : 22;
  const intraday = searchParams.get("intraday") === "1";

  if (!coCode) {
    return NextResponse.json(
      { data: [], error: "Missing index company code." },
      { status: 400 },
    );
  }

  try {
    const data = await getIndexChartData({
      coCode,
      days,
      exchange,
      intraday,
    });

    return NextResponse.json(
      {
        data,
        days,
        count: data.length,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { data: [], days, count: 0 },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
