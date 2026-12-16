import { NextResponse } from "next/server";
import { getPriceChartData } from "../../../../lib/services/stocks";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const coCode = searchParams.get("coCode");
    const exchange = searchParams.get("exchange") || "nse";
    const mode = searchParams.get("mode") || "h";
    const unit = searchParams.get("unit") || "Y";
    const value = searchParams.get("value") || "5";

    if (!coCode) {
      return NextResponse.json(
        {
          success: false,
          data: [],
          message: "coCode is required",
        },
        { status: 400 },
      );
    }

    const data = await getPriceChartData(coCode, {
      exchange,
      mode,
      unit,
      value,
      timeoutMs: 8000,
    });

    return NextResponse.json({
      success: true,
      data,
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {

    return NextResponse.json(
      {
        success: false,
        data: [],
        message:
          error instanceof Error
            ? error.message
            : "Unable to fetch chart data",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
