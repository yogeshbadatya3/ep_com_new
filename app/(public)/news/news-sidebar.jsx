"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CommonAside } from "../../../components/common/common-aside";
import {
  CommonSidebarPanel,
  defaultSidebarGroups,
} from "../../../components/common/common-sidebar";

const newsSidebarGroups = defaultSidebarGroups.filter((group) =>
  ["News", "Screener"].includes(group.title),
);

export default function NewsSidebar({
  ariaLabel = "News related links",
  post,
  marketPulse,
}) {
  return (
    <CommonAside ariaLabel={ariaLabel}>
      {marketPulse}
      {!post &&
        newsSidebarGroups.map((group) => (
          <div className="d-grid gap-3" key={group.title}>
            <CommonSidebarPanel group={group} />
          </div>
        ))}
    </CommonAside>
  );
}

// Stocks named in the article title or description.
export function NewsRelatedStocks({ post, stockCardClassName = "" }) {
  const cacheRef = useRef(new Map()); // post id -> { source, stocks }
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const postId = post?.id;

  useEffect(() => {
    if (!post) return undefined;

    const cached = cacheRef.current.get(postId);
    if (cached) {
      setResult(cached);
      return undefined;
    }

    const controller = new AbortController();
    setIsLoading(true);

    fetch("/api/news", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: post.title,
        description: getDescriptionText(post),
      }),
      signal: controller.signal,
    })
      .then((response) => response.json())
      .then((json) => {
        const data = json?.data ?? { source: "most-active", stocks: [] };
        cacheRef.current.set(postId, data);
        setResult(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResult({ source: "most-active", stocks: [] });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
    // The post object changes identity as articles load; the id is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  const stocks = result?.stocks ?? [];

  if (isLoading || !stocks.length) return null;

  return (
    <div
      className="d-flex flex-wrap align-items-center gap-2"
      aria-label="Stocks in this news"
    >
      <span className="small text-body-emphasis">Stocks in News:</span>
      {stocks.map((stock) => (
        <Link
          key={stock.coCode || stock.symbol}
          href={stock.href}
          prefetch={false}
          className={`d-inline-flex align-items-center justify-content-between gap-3 rounded-3 border px-3 py-2 small text-body text-decoration-none ${stockCardClassName}`}
          style={{ minWidth: 250 }}
        >
          <span className="d-flex flex-column" style={{ minWidth: 0 }}>
            <span className="fw-medium text-uppercase">
              {stock.symbol || stock.name}
            </span>
            {stock.symbol ? (
              <span className="d-block text-muted text-truncate" style={{ maxWidth: 150 }}>{stock.name}</span>
            ) : null}
          </span>
          <span className="d-flex flex-column align-items-end text-nowrap">
            {stock.price !== null && stock.price !== undefined ? (
              <span>₹{formatNumber(stock.price)}</span>
            ) : null}
            {stock.percent !== null && stock.percent !== undefined ? (
              <span
                className={stock.percent >= 0 ? "text-success" : "text-danger"}
              >
                {stock.percent >= 0 ? "▲" : "▼"} {formatNumber(stock.percent)}%
              </span>
            ) : null}
          </span>
        </Link>
      ))}
    </div>
  );
}

function getDescriptionText(post) {
  return [post.seo?.description, post.excerpt, stripHtml(post.content)]
    .filter(Boolean)
    .join("\n");
}

function stripHtml(html = "") {
  return String(html)
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;|&#038;/g, "&")
    .replace(/&#8217;|&#8216;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function formatNumber(value) {
  return Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
