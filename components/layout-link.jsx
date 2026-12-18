"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNewsListing } from "../lib/page-data/news-list.mjs";

// Keep the layout's Link reference in its own client bundle. Importing Link
// directly in the server layout also pulls in the catch-all route's chunks.
export function LayoutLink({ prefetch, ...props }) {
  const pathname = usePathname();
  const skipPrefetch =
    pathname === "/" ||
    pathname === "/fii-dii-data" ||
    pathname === "/market-today" ||
    isNewsListing(pathname) ||
    pathname === "/prediction" ||
    pathname === "/weekly-outlook" ||
    pathname === "/screener" ||
    pathname?.startsWith("/screener/") ||
    pathname?.startsWith("/share-price/");
  return <Link {...props} prefetch={skipPrefetch ? false : prefetch} />;
}
