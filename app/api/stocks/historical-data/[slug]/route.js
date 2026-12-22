import {
  getCompanyBySlug,
  getHistoricalDataCompanyName,
  getPriceChartData,
} from "../../../../../lib/services/stocks";
import { historicalCsv } from "../../../../../lib/page-data/historical-data.mjs";

export async function GET(request, { params }) {
  const { slug } = await params;
  const exchange = new URL(request.url).searchParams.get("exchange");
  if (exchange !== "nse" && exchange !== "bse") {
    return new Response("Invalid exchange", { status: 400 });
  }

  const company = await getCompanyBySlug(slug);
  const coCode = Number(company?.Co_Code ?? company?.co_code ?? company?.coCode);
  if (!Number.isFinite(coCode)) {
    return new Response("Company not found", { status: 404 });
  }

  const prices = await getPriceChartData(coCode, { exchange });
  if (!prices.length) {
    return new Response("Historical prices are currently unavailable.", { status: 503 });
  }

  const name = (getHistoricalDataCompanyName(company) || "historical-data")
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  const filename = encodeURIComponent(`${name}-historical-data.csv`).replace(/['()*]/g,
    (char) => "%" + char.charCodeAt(0).toString(16),
  );
  return new Response(historicalCsv(prices), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename*=UTF-8''${filename}`,
      "Cache-Control": "no-store",
    },
  });
}
