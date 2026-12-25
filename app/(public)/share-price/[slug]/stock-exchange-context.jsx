"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import StockPerformanceChart from "../../../../components/StockPerformanceChart";
import { hasUsableQuote } from "../../../../lib/stock-exchange";

const StockExchangeContext = createContext(null);

export function StockExchangeProvider({ coCode, initialExchange, nse, bse, children }) {
  const [exchange, setExchange] = useState(initialExchange);
  const [quotes, setQuotes] = useState({ nse, bse });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestRef = useRef(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  async function selectExchange(nextExchange) {
    if (nextExchange === exchange || requestRef.current) return;
    setError("");

    if (hasUsableQuote(quotes[nextExchange])) {
      setExchange(nextExchange);
      return;
    }

    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);

    try {
      const response = await fetch(
        `/api/stocks/details?coCode=${encodeURIComponent(coCode)}&exchange=${nextExchange}`,
        { cache: "no-store", signal: controller.signal },
      );
      if (!response.ok) throw new Error("Quote request failed");
      const { data } = await response.json();
      if (controller.signal.aborted) return;
      if (!hasUsableQuote(data)) {
        setError(`${nextExchange.toUpperCase()} data is currently unavailable.`);
        return;
      }
      setQuotes((current) => ({ ...current, [nextExchange]: data }));
      setExchange(nextExchange);
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(`Unable to load ${nextExchange.toUpperCase()} data. Please try again.`);
      }
    } finally {
      if (!controller.signal.aborted) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  }

  return (
    <StockExchangeContext.Provider value={{ coCode, exchange, quotes, loading, error, selectExchange }}>
      {children}
    </StockExchangeContext.Provider>
  );
}

export function useStockExchange() {
  return useContext(StockExchangeContext);
}

export function SharePriceChart({ companySymbol }) {
  const { coCode, exchange, quotes } = useStockExchange();

  return (
    <StockPerformanceChart
      coCode={coCode}
      companySymbol={companySymbol}
      exchange={exchange}
      quoteData={quotes[exchange] ?? null}
      chartHeight={330}
    />
  );
}
