"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function HeaderMarketTicker() {
  const [quotes, setQuotes] = useState([]);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/stocks/quotes", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => setQuotes(normalizeQuotes(payload?.data)))
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const tickerQuotes = [...quotes, ...quotes];

  return (
    <div className="ticker-bar position-relative">
      <div className="container-fluid px-0 d-flex align-items-center gap-3 overflow-hidden">
        <span className="live-pill d-none">
          <span aria-hidden="true" />
          LIVE
        </span>
        <div className="ticker-marquee overflow-hidden min-w-0" aria-label="Live market prices">
          {quotes.length > 0 && (
            <div className="ticker-track d-inline-flex">
              <TickerItems items={tickerQuotes} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TickerItems({ items }) {
  return items.map((quote, index) => {
    const change = Number(quote.change || 0);

    return (
      <Link
        className="ticker-item d-inline-flex align-items-center text-decoration-none"
        href={getTickerHref(quote.symbol)}
        key={`${quote.symbol}-${index}`}
        prefetch={false}
      >
        <strong>{quote.symbol}</strong>
        <span>{formatPrice(quote.price)}</span>
        <span className={change < 0 ? "text-danger" : "text-success"}>
          {formatChange(change)}
        </span>
      </Link>
    );
  });
}

function normalizeQuotes(value) {
  return Array.isArray(value)
    ? value.filter((quote) => String(quote?.symbol || "").trim())
    : [];
}

function formatPrice(price) {
  return Number(price || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatChange(change) {
  const value = Number(change || 0);
  const sign = value > 0 ? "+" : "";

  return `${sign}${value.toFixed(2)}%`;
}

function getTickerHref(symbol) {
  const normalizedSymbol = String(symbol || "")
    .trim()
    .toLowerCase();

  return normalizedSymbol ? `/share-price/${normalizedSymbol}` : "/share-price";
}
