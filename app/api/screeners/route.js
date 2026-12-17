import { NextResponse } from "next/server";
import { marketMoverPages } from "../../../lib/market-movers";
import { getMarketMoverData } from "../../../lib/services/screeners";
import { getIndexConstituents, getIndianIndices } from "../../../lib/services/indices";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  const exchange = searchParams.get("exchange") === "bse" ? "bse" : "nse";
  const period = ["today", "week", "month"].includes(searchParams.get("period"))
    ? searchParams.get("period")
    : "today";
  const limit = toBoundedInteger(searchParams.get("limit"), 100, 1, 1000);
  const page = toBoundedInteger(searchParams.get("page"), 1, 1, 10000);
  const perPage = toBoundedInteger(searchParams.get("per_page"), 100, 1, 1000);
  const indexKey = searchParams.get("index");

  if (indexKey) {
    return getIndexTopPerformers(indexKey);
  }

  if (!marketMoverPages[slug]) {
    return NextResponse.json({ data: [] }, { status: 400 });
  }

  try {
    const data = await getMarketMoverData(slug, exchange, period, {
      limit,
      currentPage: page,
      perPage,
    });

    return NextResponse.json(
      { data },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return NextResponse.json({ data: [] }, { status: 503 });
  }
}

async function getIndexTopPerformers(indexKey) {
  const supportedIndices = {
    "nifty-50": (name) => /nifty\s*50/i.test(name),
    "nifty-bank": (name) => /nifty\s*bank|bank\s*nifty/i.test(name),
    "bse-sensex": (name) => /sensex/i.test(name),
    "nifty-pharma": (name) => /nifty\s*pharma/i.test(name),
  };
  const matchesIndex = supportedIndices[indexKey];

  if (!matchesIndex) {
    return NextResponse.json({ data: [] }, { status: 400 });
  }

  try {
    const indices = await getIndianIndices();
    const index = indices.find((item) => matchesIndex(item.name));

    if (!index?.coCode) {
      return NextResponse.json({ data: [] });
    }

    const { rows } = await getIndexConstituents({
      coCode: index.coCode,
      currentPage: 1,
      perPage: 100,
    });
    const topPerformers = rows
      .filter((row) => Number.isFinite(row.percent))
      .sort((first, second) => second.percent - first.percent)
      .slice(0, 5)
      .map(({ name, symbol, nseSymbol, bseCode, price, percent }) => ({
        name,
        symbol: symbol || nseSymbol || bseCode || "",
        price,
        percent,
      }));

    return NextResponse.json(
      { data: topPerformers },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ data: [] }, { status: 503 });
  }
}

function toBoundedInteger(value, fallback, minimum, maximum) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isInteger(parsed)
    ? Math.min(Math.max(parsed, minimum), maximum)
    : fallback;
}
