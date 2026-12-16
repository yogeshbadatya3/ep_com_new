import { NextResponse } from "next/server";
import { getAskAnalystDetails } from "../../../../lib/services/stocks";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request) {
  const params = request.nextUrl.searchParams;
  const symbol = params.get("symbol")?.trim() || "";
  const coCode = params.get("coCode")?.trim() || "";

  try {
    if (coCode) {
      const data = await getAskAnalystDetails(coCode, { revalidate: 0 });

      if (data) {
        return json(data);
      }
    }

    if (symbol) {
      const data = await getAskAnalystDetails(symbol, { revalidate: 0 });

      if (data) {
        return json(data);
      }
    }

    return json(null);
  } catch {
    return NextResponse.json(
      { data: null },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}

function json(data) {
  return NextResponse.json(
    { data },
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}
