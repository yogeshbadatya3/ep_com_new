"use client";

import React, { useEffect, useRef, useState } from "react";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";

const REPLY_DELAY_MS = 700;

function getCurrentTime() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function buildAnalystReplies(symbol, data) {
  if (Array.isArray(data?.analysts) && data.analysts.length > 0) {
    return data.analysts.map((msg) => String(msg).trim()).filter(Boolean);
  }
  return [
    `Sorry, I couldn't find a short-term view for ${symbol} right now. Please try again shortly.`,
  ];
}

function formatAnalystText(text) {
  if (!text) return text;
  return text
    .replace(
      /\b(Positive)\b/gi,
      '<span class="text-success fw-semibold">$1</span>',
    )
    .replace(
      /\b(Negative)\b/gi,
      '<span class="text-danger fw-semibold">$1</span>',
    )
    .replace(
      /(\d+(?:\.\d+)?)/g,
      '<span class="text-primary fw-semibold">$1</span>',
    );
}

async function fetchStockSearch(query) {
  const response = await fetch(
    `/api/stocks/search?q=${encodeURIComponent(query)}`,
    {
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    },
  );

  if (!response.ok) {
    return [];
  }

  const payload = await response.json();
  return Array.isArray(payload?.data) ? payload.data : [];
}

async function fetchAnalystDetails({ coCode, symbol }) {
  const params = new URLSearchParams();

  if (coCode) {
    params.set("coCode", String(coCode));
  }

  if (symbol) {
    params.set("symbol", String(symbol));
  }

  const response = await fetch(`/api/ask-the-analyst/details?${params}`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    return null;
  }

  const payload = await response.json();
  return payload?.data ?? null;
}

export default function AskTheAnalyst() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState("");

  const boxRef = useRef(null);
  const timersRef = useRef([]);

  useEffect(() => () => timersRef.current.forEach(clearTimeout), []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setActiveIndex(-1);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const results = await fetchStockSearch(trimmed);
        if (!cancelled) {
          const list = Array.isArray(results) ? results : [];
          setSuggestions(list);
          setActiveIndex(list.length > 0 ? 0 : -1);
        }
      } catch (err) {
        console.error("Ask The Analyst search failed:", err);
        if (!cancelled) {
          setSuggestions([]);
          setActiveIndex(-1);
        }
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (boxRef.current && !boxRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const queueReplies = (lines) => {
    setIsTyping(true);
    lines.forEach((line, i) => {
      const timer = setTimeout(
        () => {
          setMessages((current) => [
            ...current,
            {
              id: `a-${Date.now()}-${i}`,
              role: "analyst",
              text: line,
              time: getCurrentTime(),
            },
          ]);
          if (i === lines.length - 1) setIsTyping(false);
        },
        REPLY_DELAY_MS * (i + 1),
      );
      timersRef.current.push(timer);
    });
  };

  const handleSelect = async (item) => {
    const symbol = String(item.symbol ?? item.Symbol ?? "").toUpperCase();
    const coCode = item.coCode ?? item.CoCode ?? "";
    const name = item.name ?? item.Name ?? symbol;
    if (!symbol) return;

    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    setIsTyping(false);

    setQuery("");
    setSuggestions([]);
    setShowSuggestions(false);
    setActiveIndex(-1);
    setError("");

    setMessages([
      {
        id: `u-${Date.now()}`,
        role: "user",
        text: `I want to know the short term view for ${symbol}.`,
        time: getCurrentTime(),
      },
    ]);

    try {
      const data = await fetchAnalystDetails({ coCode, symbol });
      if (!data) {
        queueReplies([
          `Sorry, I couldn't find a prediction for ${name} (${symbol}) right now. Please try again shortly.`,
        ]);
        return;
      }
      queueReplies(buildAnalystReplies(symbol, data));
    } catch {
      setError("Something went wrong. Please try again.");
    }
  };

  const handleKeyDown = (event) => {
    if (!showSuggestions || suggestions.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      handleSelect(suggestions[activeIndex >= 0 ? activeIndex : 0]);
    } else if (event.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  return (
    <BootstrapPageShell>
      <div
        className="rounded-4  border shadow-sm overflow-hidden mx-auto"
        style={{ maxWidth: "560px" }}
      >
        {/* Header */}
        <div className="bg-black text-white p-3 d-flex align-items-center gap-3">
          <img
            src="/images/home/EP.svg"
            alt="EquityPandit"
            width={42}
            height={42}
            className="flex-shrink-0"
          />
          <div className="flex-grow-1">
            <h1 className="fs-5 fw-bold mb-0">Ask The Analyst</h1>
            <p className="small opacity-75 mb-0">
              Ask about any stock & get instant answers
            </p>
          </div>

          {/* Ask the Analyst illustration */}
          <img
            src="/images/ask-the-analyst/ask1.webp"
            alt="Ask The Analyst illustration"
            className="d-none d-sm-block flex-shrink-0"
            style={{
              height: "44px",
              width: "auto",
              objectFit: "contain",
            }}
          />
        </div>

        <div className="p-3">
          {/* Search */}
          <div className="position-relative" ref={boxRef}>
            <div className="input-group border overflow-hidden">
              <span className="input-group-text bg-transparent border-0 ps-3">
                <i className="fa fa-search text-secondary"></i>
              </span>
              <input
                type="text"
                className="form-control border-0 bg-transparent shadow-none"
                placeholder="Search company or symbol..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() =>
                  query.trim().length >= 2 && setShowSuggestions(true)
                }
                onKeyDown={handleKeyDown}
              />
              <button
                type="button"
                className="btn btn-secondary rounded-circle m-1 d-flex align-items-center justify-content-center"
                style={{ width: "40px", height: "40px" }}
                onClick={() =>
                  suggestions.length > 0 &&
                  handleSelect(suggestions[activeIndex >= 0 ? activeIndex : 0])
                }
              >
                <i className="fa fa-search"></i>
              </button>
            </div>

            {/* Suggestions dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <ul
                className="list-group position-absolute start-0 end-0 shadow border rounded-3 overflow-hidden  mt-1"
                style={{
                  zIndex: 30,
                  maxHeight: "240px",
                  overflowY: "auto",
                }}
              >
                {suggestions.map((item, i) => {
                  const symbol = String(
                    item.symbol ?? item.Symbol ?? "",
                  ).toUpperCase();
                  const name = item.name ?? item.Name ?? symbol;
                  const isActive = i === activeIndex;

                  return (
                    <li
                      key={item.id ?? symbol ?? i}
                      className={`list-group-item list-group-item-action border-0 border-bottom py-2 px-3 ${
                        isActive ? "active" : ""
                      }`}
                      style={{ cursor: "pointer" }}
                      onMouseDown={() => handleSelect(item)}
                      onMouseEnter={() => setActiveIndex(i)}
                    >
                      {name} - {symbol}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Messages area — no scrolling */}
          <div className="mt-3" style={{ minHeight: "280px" }}>
            {/* Empty state */}
            {messages.length === 0 && !isTyping && (
              <div className="text-center py-5 px-3">
                <div
                  className="d-inline-flex align-items-center justify-content-center position-relative mb-3"
                  style={{ width: "90px", height: "90px" }}
                >
                  <div
                    className="bg-primary-subtle rounded-2 d-flex align-items-center justify-content-center"
                    style={{ width: "68px", height: "68px" }}
                  >
                    <i className="fa fa-search fa-2x text-primary"></i>
                  </div>

                  <span
                    className="position-absolute bg-primary rounded-circle"
                    style={{
                      width: "6px",
                      height: "6px",
                      top: "8px",
                      right: "12px",
                      opacity: 0.7,
                    }}
                  ></span>
                  <span
                    className="position-absolute bg-primary rounded-circle"
                    style={{
                      width: "4px",
                      height: "4px",
                      top: "22px",
                      right: "4px",
                      opacity: 0.5,
                    }}
                  ></span>
                  <span
                    className="position-absolute bg-primary rounded-circle"
                    style={{
                      width: "5px",
                      height: "5px",
                      bottom: "14px",
                      left: "6px",
                      opacity: 0.6,
                    }}
                  ></span>
                  <span
                    className="position-absolute bg-primary rounded-circle"
                    style={{
                      width: "3px",
                      height: "3px",
                      bottom: "28px",
                      left: "0px",
                      opacity: 0.4,
                    }}
                  ></span>
                </div>

                <h6 className="fw-semibold text-body mb-1">No messages yet</h6>
                <p
                  className="small text-secondary mb-0"
                  style={{ maxWidth: "260px", margin: "0 auto" }}
                >
                  Start by searching for a company or symbol above
                  <br />
                  and ask your question.
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`d-flex mb-3 align-items-start gap-2 ${
                  msg.role === "user" ? "justify-content-end" : ""
                }`}
              >
                {msg.role === "analyst" && (
                  <img
                    src="/images/home/EP.svg"
                    alt="EquityPandit"
                    width={32}
                    height={32}
                    className="border flex-shrink-0"
                  />
                )}

                <div
                  className={`px-3 py-2 rounded-2 ${
                    msg.role === "user"
                      ? "bg-primary text-white"
                      : "-secondary text-body-emphasis border"
                  }`}
                  style={{ maxWidth: "82%" }}
                >
                  {msg.role === "analyst" ? (
                    <div
                      dangerouslySetInnerHTML={{
                        __html: formatAnalystText(msg.text),
                      }}
                    />
                  ) : (
                    <div>{msg.text}</div>
                  )}

                  <div
                    className={`d-flex align-items-center justify-content-end gap-1 mt-1 small ${
                      msg.role === "user"
                        ? "text-white opacity-75"
                        : "text-secondary"
                    }`}
                    style={{ fontSize: "0.7rem" }}
                  >
                    <span>{msg.time}</span>
                    {msg.role === "user" && (
                      <i
                        className="fa fa-check"
                        style={{ fontSize: "0.65rem" }}
                      ></i>
                    )}
                  </div>
                </div>

                {msg.role === "user" && (
                  <div
                    className="bg-white border rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{
                      width: "32px",
                      height: "32px",
                    }}
                  >
                    <i
                      className="fa fa-user text-primary"
                      style={{ fontSize: "0.85rem" }}
                    ></i>
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="d-flex align-items-start gap-2 mb-3">
                <img
                  src="/images/home/EP.svg"
                  alt="EquityPandit"
                  width={32}
                  height={32}
                  className="border flex-shrink-0"
                />
                <div className="px-3 py-2 rounded-2 -secondary text-secondary border">
                  <span className="spinner-grow spinner-grow-sm me-1"></span>
                  typing...
                </div>
              </div>
            )}

            {error && <p className="text-danger small mt-2 mb-0">{error}</p>}
          </div>
        </div>

        {/* Footer disclaimer */}
        <div className="border-top px-3 py-2 small text-secondary d-flex align-items-start gap-2 -tertiary">
          <i className="fa fa-shield-alt mt-1 flex-shrink-0"></i>
          <span>
            Investments in securities market are subject to market risks. Read
            all the related documents carefully.
          </span>
        </div>
      </div>
    </BootstrapPageShell>
  );
}
