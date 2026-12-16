import { NextResponse } from "next/server";
import { getMarketScanRows, normalizeMarketScan } from "../../../lib/services/screeners";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const allowedScans = new Set(["gap", "morning", "circuit", "performance", "trend", "near52", "fundamental", "technical"]);

export async function GET(request) {
  const params = request.nextUrl.searchParams;
  const scan = params.get("scan");
  if (!allowedScans.has(scan)) {
    return NextResponse.json({ data: [] }, { status: 400 });
  }

  const filters = Object.fromEntries(params.entries());
  try {
    const rows = await getMarketScanRows(scan, { ...filters, perPage: 5, currentPage: 1 });
    return NextResponse.json({
      data: rows.map(normalizeMarketScan).filter(Boolean).slice(0, 5),
    });
  } catch {
    return NextResponse.json({ data: [] }, { status: 503 });
  }
}
