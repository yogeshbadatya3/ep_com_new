"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  getHeaderMostActiveStocks,
  searchHeaderStocks,
} from "../lib/services/header-search-actions";

const DEBOUNCE_MS = 250;
const RECENT_SEARCH_KEY = "ep-recent-searches";
const RECENT_SEARCH_LIMIT = 3;

function loadRecentSearches() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCH_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, RECENT_SEARCH_LIMIT) : [];
  } catch {
    return [];
  }
}

function saveRecentSearches(list) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(list));
  } catch {
    // fail silently
  }
}

export function HeaderSearch({
  searchAction,
  placeholder = "Search for a company",
}) {
  const router = useRouter();
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  const isFocusedRef = useRef(false);
  const suppressReopenRef = useRef(false);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  // Backdrop shows while the box is focused, even before the dropdown opens
  const [isFocused, setIsFocused] = useState(false);
  const showBackdrop = isOpen || isFocused;
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState([]);
  const [mostActiveStocks, setMostActiveStocks] = useState([]);

  useEffect(() => {
    setRecentSearches(loadRecentSearches());
  }, []);

  useEffect(() => {
    let cancelled = false;
    getHeaderMostActiveStocks()
      .then((stocks) => {
        if (!cancelled)
          setMostActiveStocks(Array.isArray(stocks) ? stocks : []);
      })
      .catch((err) => console.error("Most active stocks failed to load:", err));
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setResults([]);

      if (suppressReopenRef.current) {
        suppressReopenRef.current = false;
      } else {
        setIsOpen(isFocusedRef.current && trimmed.length === 0);
      }

      setHighlightedIndex(-1);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      try {
        const data =
          typeof searchAction === "function"
            ? await searchAction(trimmed)
            : await searchHeaderStocks(trimmed);
        const list = Array.isArray(data) ? data : [];
        setResults(list);
        setIsOpen(list.length > 0);
        setHighlightedIndex(-1);
      } catch (err) {
        console.error("Header search failed:", err);
        setResults([]);
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(debounceRef.current);
  }, [query, recentSearches.length, searchAction]);

  // Click outside â†’ close
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function closeAndReset() {
    suppressReopenRef.current = true;
    setIsOpen(false);
    setQuery("");
    setResults([]);
    setHighlightedIndex(-1);
  }

  function addToRecentSearches(item) {
    setRecentSearches((prev) => {
      const withoutDupe = prev.filter((entry) => entry.id !== item.id);
      const next = [item, ...withoutDupe].slice(0, RECENT_SEARCH_LIMIT);
      saveRecentSearches(next);
      return next;
    });
  }

  function clearRecentSearches(event) {
    event.preventDefault();
    event.stopPropagation();
    setRecentSearches([]);
    saveRecentSearches([]);
    setIsOpen(false);
  }

  function removeRecentSearch(event, id) {
    event.preventDefault();
    event.stopPropagation();
    setRecentSearches((prev) => {
      const next = prev.filter((entry) => entry.id !== id);
      saveRecentSearches(next);
      return next;
    });
  }

  function selectItem(item) {
    if (!item) return;
    addToRecentSearches(item);
    closeAndReset(); // clears input + closes dropdown (and suppresses reopen)
    router.push(item.href);
  }

  function scrollOptionIntoView(index) {
    const el = document.getElementById(`site-search-option-${index}`);
    if (el) el.scrollIntoView({ block: "nearest" });
  }

  // Keep the recent-search menu capped even if older localStorage data has more.
  const visibleRecentSearches = recentSearches.slice(0, RECENT_SEARCH_LIMIT);
  const isShowingRecentSearches = query.trim().length < 2;
  const activeList = isShowingRecentSearches
    ? [...visibleRecentSearches, ...mostActiveStocks]
    : results;

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeAndReset();
      inputRef.current?.blur();
      return;
    }

    if (!isOpen || activeList.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((prev) => {
        const next = (prev + 1) % activeList.length;
        scrollOptionIntoView(next);
        return next;
      });
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((prev) => {
        const next = prev <= 0 ? activeList.length - 1 : prev - 1;
        scrollOptionIntoView(next);
        return next;
      });
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item =
        highlightedIndex >= 0 ? activeList[highlightedIndex] : activeList[0];
      selectItem(item);
    }
  }

  return (
    <>
      {showBackdrop && (
        <div
          onClick={() => {
            closeAndReset();
            inputRef.current?.blur();
          }}
          className="header-search-backdrop position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50"
          style={{
            zIndex: 1040,
            pointerEvents: "none",
            transition: "opacity 150ms ease",
          }}
          aria-hidden="true"
        />
      )}

      <div
        className="header-search-wrap position-relative w-100"
        ref={wrapRef}
        // Above the backdrop (1040) only while open, so the box stays usable
        // and bright instead of being dimmed with the rest of the page.
        style={showBackdrop ? { zIndex: 1041 } : undefined}
      >
        {/* Animated border (as on equitypandit.com): a conic gradient spins
            behind the box via Bootstrap's spinner-border keyframes and shows
            through the 1.5px padding. */}
        <div
          className={`position-relative overflow-hidden ${isOpen ? "rounded-top-3 rounded-bottom-0 bg-white border shadow" : "rounded-3"}`}
          style={{ padding: isOpen ? 0 : 1.5 }}
        >
          {!isOpen && (
            <span
              className="position-absolute top-50 start-50"
              aria-hidden="true"
              style={{
                width: 1000,
                height: 1000,
                margin: "-500px 0 0 -500px",
                background:
                  "conic-gradient(transparent 0deg 300deg, #00477a 330deg, #00a2ff 345deg, #fff 350deg, #00a2ff 355deg, transparent 360deg)",
                animation: "spinner-border 4s linear infinite",
              }}
            />
          )}
          <form
            className={`w-100 overflow-hidden bg-white ${isOpen ? "d-flex border-0 rounded-0 shadow-none" : "input-group border rounded-0 shadow-sm"}`}
            style={
              isOpen
                ? { height: 34, borderBottom: "1px solid #dee2e6" }
                : undefined
            }
            role="search"
            autoComplete="off"
            onSubmit={(event) => {
              event.preventDefault();

              if (activeList.length > 0) {
                selectItem(
                  highlightedIndex >= 0
                    ? activeList[highlightedIndex]
                    : activeList[0],
                );
              }
            }}
          >
            <label className="visually-hidden" htmlFor="site-search">
              Search stocks
            </label>

            <input
              ref={inputRef}
              id="site-search"
              className="form-control min-w-0 flex-grow-1 border-0 rounded-0 py-0 small bg-white text-dark shadow-none"
              style={isOpen ? { width: 0 } : undefined}
              type="search"
              suppressHydrationWarning
              placeholder={placeholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => {
                isFocusedRef.current = true;
                setIsFocused(true);
                const trimmed = query.trim();

                if (trimmed.length >= 2 && results.length > 0) {
                  setIsOpen(true);
                } else if (trimmed.length === 0) {
                  setIsOpen(true);
                }
              }}
              onBlur={() => {
                isFocusedRef.current = false;
                setIsFocused(false);
              }}
              role="combobox"
              aria-expanded={isOpen}
              aria-controls={"site-search-listbox"}
              aria-autocomplete="list"
              aria-activedescendant={
                highlightedIndex >= 0
                  ? `site-search-option-${highlightedIndex}`
                  : undefined
              }
            />

            <button
              className="btn order-first border-0 rounded-0 bg-white px-3 text-dark"
              style={isOpen ? { padding: "0 10px 0 14px" } : undefined}
              type="submit"
              aria-label="Search"
            >
              <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            </button>
          </form>
        </div>
        {isOpen && (activeList.length > 0 || isShowingRecentSearches) && (
          <ul
            id={"site-search-listbox"}
            role="listbox"
            className="dropdown-menu show position-absolute w-100 m-0 border-0 rounded-top-0 rounded-bottom-3 shadow pt-0 pb-0 overflow-auto"
            style={{
              top: "100%",
              left: 0,
              width: "100%",
              maxHeight: "min(460px, 70vh)",
              zIndex: 1050,
            }}
          >
            {isShowingRecentSearches && visibleRecentSearches.length > 0 && (
              <li
                role="presentation"
                className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom sticky-top bg-body"
              >
                <small className="text-muted fw-medium text-uppercase small">
                  Recent
                </small>
                {visibleRecentSearches.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-muted text-decoration-none"
                    onClick={clearRecentSearches}
                  >
                    Clear
                  </button>
                )}
              </li>
            )}

            {activeList.map((item, index) => {
              const isRecentItem =
                isShowingRecentSearches && index < visibleRecentSearches.length;
              const changePercent = Number(item.changePercent);
              const hasChangePercent =
                item.changePercent !== null &&
                item.changePercent !== undefined &&
                Number.isFinite(changePercent);
              return (
                <Fragment
                  key={`${isRecentItem ? "recent" : "result"}-${item.id}-${index}`}
                >
                  {isShowingRecentSearches &&
                    index === visibleRecentSearches.length && (
                      <li role="presentation" className="px-3 py-2 border-top">
                        <small className="text-muted fw-medium text-uppercase small">
                          Most Active
                        </small>
                      </li>
                    )}
                  <li role="presentation">
                    <div
                      className={`dropdown-item d-flex align-items-center justify-content-between gap-2 py-2 text-body ${isRecentItem ? "" : "border-bottom"}`}
                      style={{
                        backgroundColor:
                          index === highlightedIndex
                            ? "rgba(127, 127, 127, 0.18)"
                            : "transparent",
                      }}
                      onMouseEnter={() => setHighlightedIndex(index)}
                    >
                      <Link
                        href={item.href}
                        id={`site-search-option-${index}`}
                        role="option"
                        aria-selected={index === highlightedIndex}
                        className="text-decoration-none text-body d-flex align-items-center gap-2 flex-grow-1 text-truncate order-1"
                        onClick={(e) => {
                          e.preventDefault();
                          selectItem(item); // closes + clears + navigates
                        }}
                      >
                        {isRecentItem && (
                          <i className="fa-solid fa-clock-rotate-left text-muted small flex-shrink-0" />
                        )}
                        <div className="text-truncate">
                          <div className="text-truncate fw-medium">
                            {item.name}
                          </div>
                          {item.symbol && (
                            <small className="text-muted text-truncate d-block text-uppercase">
                              {item.symbol}
                            </small>
                          )}
                        </div>
                      </Link>

                      {!isRecentItem && hasChangePercent && (
                        <small
                          className={`order-2 ms-auto flex-shrink-0 ${changePercent < 0 ? "text-danger" : "text-success"}`}
                        >
                          <i
                            className={`fa-solid ${changePercent < 0 ? "fa-caret-down" : "fa-caret-up"} me-1`}
                            aria-hidden="true"
                          />
                          {changePercent > 0 ? "+" : ""}
                          {changePercent.toFixed(2)}%
                        </small>
                      )}

                      {/* Individual remove button â€“ only for recent, always
                      ordered last so it renders on the right */}
                      {isRecentItem && (
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-1 text-muted flex-shrink-0 rounded-circle ms-auto order-2"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => removeRecentSearch(e, item.id)}
                          aria-label={`Remove ${item.name}`}
                        >
                          <i className="fa-solid fa-xmark" />
                        </button>
                      )}
                    </div>
                  </li>
                </Fragment>
              );
            })}
            {isShowingRecentSearches && mostActiveStocks.length === 0 && (
              <li role="presentation" className="px-3 py-2 border-top">
                <small className="text-muted fw-medium text-uppercase small">
                  Most Active
                </small>
              </li>
            )}
          </ul>
        )}
      </div>
    </>
  );
}
