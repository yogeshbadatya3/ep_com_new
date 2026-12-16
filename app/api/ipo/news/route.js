import { NextResponse } from "next/server";
import { getIpoNews } from "../../../../lib/services/news";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const params = new URL(request.url).searchParams;
    const requestedPage = Number(params.get("page"));
    const requestedPageSize = Number(params.get("per_page"));
    const page =
      Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const perPage = Number.isInteger(requestedPageSize)
      ? Math.min(Math.max(requestedPageSize, 1), 20)
      : 5;
    const result = await getIpoNews({ page, perPage });

    return NextResponse.json(result, { headers: cacheHeaders() });
  } catch {
    return NextResponse.json(
      { posts: [], hasMore: false },
      {
        status: 503,
        headers: cacheHeaders(),
      }
    );
  }
}

function cacheHeaders() {
  return {
    "Cache-Control": "no-store",
  };
}
