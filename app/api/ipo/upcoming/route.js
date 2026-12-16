import { NextResponse } from "next/server";
import { getUpcomingIpos, ipoCacheHeaders } from "../../../../lib/services/ipo";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getUpcomingIpos();

    return NextResponse.json(
      { data },
      {
        headers: ipoCacheHeaders(),
      },
    );
  } catch {
    return NextResponse.json(
      { data: [] },
      {
        status: 503,
        headers: ipoCacheHeaders(),
      },
    );
  }
}
