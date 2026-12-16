"use client";

import { useEffect, useState } from "react";

export function MarketMoverFilters({
  slug,
  initialExchange,
  initialPeriod,
  showPeriod,
  onSelectionChange,
  onDataChange,
}) {
  const [exchange, setExchange] = useState(initialExchange);
  const [period, setPeriod] = useState(initialPeriod);
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    setExchange(initialExchange);
    setPeriod(initialPeriod);
  }, [slug, initialExchange, initialPeriod]);

  async function updateFilters(nextExchange, nextPeriod) {
    setExchange(nextExchange);
    setPeriod(nextPeriod);
    onSelectionChange({
      exchange: nextExchange,
      period: nextPeriod,
    });
    setIsPending(true);

    try {
      const params = new URLSearchParams({
        slug,
        exchange: nextExchange,
        ...(showPeriod ? { period: nextPeriod } : {}),
      });

      const response = await fetch(`/api/screeners?${params.toString()}`);
      const result = response.ok ? await response.json() : { data: [] };

      onDataChange({
        data: Array.isArray(result.data) ? result.data : [],
        exchange: nextExchange,
        period: nextPeriod,
      });
    } catch {
      onDataChange({
        data: [],
        exchange: nextExchange,
        period: nextPeriod,
      });
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div
      className="d-flex flex-wrap align-items-center gap-2"
      aria-busy={isPending}
    >
      <div
        className="btn-group btn-group-sm rounded-3"
        role="group"
        aria-label="Exchange"
      >
        {["nse", "bse"].map((value) => (
          <button
            className={`btn ${
              exchange === value ? "btn-primary text-white" : "btn-outline-primary"
            }`}
            disabled={isPending}
            key={value}
            onClick={() => updateFilters(value, period)}
            type="button"
          >
            {value.toUpperCase()}
          </button>
        ))}
      </div>

      {showPeriod ? (
        <div
          className="btn-group btn-group-sm"
          role="group"
          aria-label="Period"
        >
          {[
            ["today", "Today"],
            ["week", "Week"],
            ["month", "Month"],
          ].map(([value, label]) => (
            <button
              className={`btn ${
                period === value ? "btn-primary text-white" : "btn-outline-primary"
              }`}
              disabled={isPending}
              key={value}
              onClick={() => updateFilters(exchange, value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      {isPending ? (
        <span
          className="spinner-border spinner-border-sm text-primary align-self-center"
          aria-label="Loading market data"
          role="status"
        />
      ) : null}
    </div>
  );
}
