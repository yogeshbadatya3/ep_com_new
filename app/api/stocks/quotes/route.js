import { NextResponse } from "next/server";
import { getHeaderTickerQuotes } from "../../../../lib/services/header-ticker";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getHeaderTickerQuotes();

  return NextResponse.json(
    { data },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
