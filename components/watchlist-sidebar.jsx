"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { noticeRequested, selectAuth } from "../lib/store/auth-slice";
import {
  addToWatchlist,
  clearWatchlistTab,
  moveWatchlistStock,
  placeWatchlistStock,
  removeFromWatchlist,
  stockCoCode,
  useWatchlistSession,
  setActiveWatchlistTab,
  useWatchlistStore,
} from "./watchlist-button";
import { TabNav } from "./tab-nav";
import { CommonTable } from "./CommonTable";
import { StickySidebar } from "./common/sticky-sidebar";

const SEARCH_API = "/api/stocks/search";
const QUOTE_API = "/api/stocks/details";
const DEFAULT_TABS = [1, 2, 3];
const CLOSED_KEY = "ep-watchlist-closed";
const SORT_KEY = "ep-watchlist-sort";
// Above the table's sticky header row (Bootstrap's sticky-top is 1020).
const POPOVER_Z_INDEX = 1030;

const OpenPopupContext = createContext({});

function tabLabel(tab) {
  return tab === DEFAULT_TABS[0] ? "My Watchlist" : `Watchlist ${tab}`;
}

function stockSlug(symbol) {
  return String(symbol ?? "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getValue(source, keys) {
  if (!source) return null;
  for (const key of keys) {
    const value = source[key];
    if (value !== null && value !== undefined && value !== "") return value;
  }
  return null;
}

function getNumber(source, keys) {
  const value = getValue(source, keys);
  if (value === null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function formatNumber(value) {
  return value === null
    ? "--"
    : value.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
}

async function fetchQuote(coCode, exchange) {
  const response = await fetch(
    `${QUOTE_API}?coCode=${encodeURIComponent(coCode)}&exchange=${exchange}`,
    { headers: { Accept: "application/json" } },
  );
  const payload = await response.json().catch(() => ({}));
  return response.ok ? payload?.data || null : null;
}

// Quotes kept across stock pages, so the sidebar shows prices at once when it
// remounts; ones older than QUOTE_TTL are fetched again in the background.
const QUOTE_TTL = 60 * 1000;
const quoteCache = {};
const quoteFetchedAt = {};
const quoteRequests = new Map();

// One request per stock at a time, shared by every sidebar waiting on it.
function loadQuote(coCode) {
  if (!quoteRequests.has(coCode)) {
    const request = fetchStockQuote(coCode)
      .catch(() => null)
      .then((quote) => {
        // A failed refresh keeps the last price.
        if (quote || !(coCode in quoteCache)) quoteCache[coCode] = quote;
        quoteFetchedAt[coCode] = Date.now();
        quoteRequests.delete(coCode);
        return quoteCache[coCode];
      });
    quoteRequests.set(coCode, request);
  }
  return quoteRequests.get(coCode);
}

// NSE first; BSE-only stocks have no NSE price.
async function fetchStockQuote(coCode) {
  const nse = await fetchQuote(coCode, "nse").catch(() => null);
  if (getNumber(nse, ["Price", "price"]) !== null) {
    return { ...nse, exchange: "NSE" };
  }
  const bse = await fetchQuote(coCode, "bse").catch(() => null);
  return bse ? { ...bse, exchange: "BSE" } : nse;
}

function toRow(stock, quote) {
  const symbol = String(
    getValue(stock, ["symbol"]) || getValue(quote, ["symbol", "Symbol"]) || "",
  ).toUpperCase();
  const name = String(
    getValue(stock, ["name", "coName"]) ||
      getValue(quote, ["lname", "LNAME", "CompLname", "co_name", "sc_name"]) ||
      symbol ||
      "--",
  );
  const priceDiff = getNumber(quote, ["PriceDiff", "Pricediff", "priceDiff"]);
  const changePercent = getNumber(quote, ["change", "Change"]);

  return {
    coCode: stockCoCode(stock),
    // A failed quote is stored as null; undefined means it is still loading.
    loading: quote === undefined,
    symbol,
    name,
    exchange: quote?.exchange || "",
    price: getNumber(quote, ["Price", "price"]),
    priceDiff,
    changePercent,
    // Keep ampersand symbols in the same literal route form used by the
    // share-price page (for example /share-price/M&M).
    href: symbol
      ? `/share-price/${symbol.includes("&") ? symbol : stockSlug(symbol)}`
      : null,
  };
}

const WATCHLIST_SORTS = [
  { label: "Sort by CMP", field: "price" },
  { label: "Sort by CMP %", field: "changePercent" },
];

const SORT_DIRECTIONS = [
  { label: "High-Low", direction: "desc" },
  { label: "Low-High", direction: "asc" },
];

// Rows without a price stay at the bottom, whichever way the list is sorted.
function sortRows(rows, sort) {
  if (!sort) return rows;
  const [field, direction] = sort.split(":");
  const sign = direction === "desc" ? -1 : 1;
  const hasValue = (row) => !row.loading && row[field] !== null;

  return [...rows].sort((a, b) => {
    if (!hasValue(a) || !hasValue(b)) return hasValue(b) - hasValue(a);
    return sign * (a[field] - b[field]);
  });
}

// Right-aligned placeholder bars for a price that is still loading.
function LoadingLines() {
  return (
    <span className="d-block placeholder-glow" aria-busy="true">
      <span className="placeholder placeholder-xs col-7 d-block mb-1 ms-auto me-0" />
      <span className="placeholder placeholder-xs col-10 d-block ms-auto me-0" />
      <span className="visually-hidden">Loading...</span>
    </span>
  );
}

const WATCHLIST_COLUMNS = [
  {
    key: "company",
    title: <span className="text-body-emphasis">Company</span>,
    cellTag: "th",
    // Same cells and text styles as the home page's Top Rating table
    headerClassName: "text-start text-nowrap py-2 px-3 align-bottom",
    cellClassName: "py-1 px-3 text-start text-nowrap small",
    style: { maxWidth: 0 },
    render: (row) => {
      // Stocks saved with only a coCode get their name from the quote.
      if (row.loading && !row.symbol) {
        return (
          <span className="d-block placeholder-glow" aria-busy="true">
            <span className="placeholder placeholder-xs col-5 d-block" />
          </span>
        );
      }
      const content = (
        <span className="d-flex align-items-center gap-1 w-100 overflow-hidden">
          <span
            className={`fw-semibold text-truncate primary-hover${row.selected ? " text-primary" : ""}`}
          >
            {row.symbol || row.name}
          </span>
          {row.exchange ? (
            <span
              className="text-secondary fw-normal flex-shrink-0"
              style={{ fontSize: "0.625rem" }}
            >
              {row.exchange}
            </span>
          ) : null}
        </span>
      );
      return row.href ? (
        <Link
          href={row.href}
          className="d-flex align-items-center gap-2 text-nowrap text-decoration-none screener-stock-link text-start"
          title={row.name}
          aria-current={row.selected ? "page" : undefined}
        >
          {content}
        </Link>
      ) : (
        content
      );
    },
  },
  {
    key: "ltp",
    title: <span className="text-body-emphasis">CMP </span>,
    headerClassName: "text-end text-nowrap py-2 px-3 align-bottom",
    cellClassName: "py-1 px-3 text-end text-nowrap small lh-sm",
    style: { width: 130 },
    render: (row) => {
      if (row.loading) return <LoadingLines />;
      const changeColor =
        row.price === null || !row.priceDiff
          ? "secondary"
          : row.priceDiff < 0
            ? "danger"
            : "success";
      return (
        <span className="d-flex w-100 flex-column align-items-end">
          <span
            className={`fw-semibold d-inline-flex align-items-center gap-1 text-${changeColor}`}
          >
            {formatNumber(row.price)}
            {changeColor !== "secondary" ? (
              <i
                className={`fa-solid ${changeColor === "danger" ? "fa-caret-down" : "fa-caret-up"}`}
                aria-hidden="true"
              />
            ) : null}
          </span>
          <span className="small text-secondary">
            {row.priceDiff > 0 ? "+" : ""}
            {formatNumber(row.priceDiff)} ({row.changePercent > 0 ? "+" : ""}
            {formatNumber(row.changePercent)}%)
          </span>
        </span>
      );
    },
  },
];

// `fill`: fills its parent (the phone offcanvas) instead of the fixed
// sticky-sidebar height, without its own border.
export function WatchlistSidebar({ activeCoCode = "", onClose, fill = false }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => selectAuth(state).user);
  const isLoginDone = useWatchlistSession();
  const { stocksByTab, loaded, loadError } = useWatchlistStore();
  const [activeTab, setActiveTab] = useState(DEFAULT_TABS[0]);

  // Watchlist buttons on the page add to the tab open here.
  useEffect(() => {
    setActiveWatchlistTab(activeTab);
  }, [activeTab]);
  useEffect(() => () => setActiveWatchlistTab(null), []);
  // Tabs added here stay local until a stock is saved to them.
  const [extraTabs, setExtraTabs] = useState([]);
  const [quotes, setQuotes] = useState(() => ({ ...quoteCache }));
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sort, setSort] = useState("");
  const [sortOpen, setSortOpen] = useState(false);
  // "Manage" in the footer: every watchlist in one list, with move, remove
  // and clear, instead of the open tab's table.
  const [managing, setManaging] = useState(false);
  // "tab:coCode" of the row whose "Move to" menu is open.
  const [moveMenu, setMoveMenu] = useState("");
  // Drag to reorder in the manage list: the stock being dragged, and where it
  // would land ({ tab, index }) if dropped now.
  const [drag, setDrag] = useState(null);
  const [dropAt, setDropAt] = useState(null);
  const dropAtRef = useRef(null);
  const listRef = useRef(null);
  const searchRef = useRef(null);
  const sortRef = useRef(null);

  const signedIn = isLoginDone === true;
  const tabs = Array.from(
    new Set([
      ...DEFAULT_TABS,
      ...Object.keys(stocksByTab)
        .map(Number)
        .filter((tab) => stocksByTab[tab]?.length),
      ...extraTabs,
    ]),
  ).sort((a, b) => a - b);
  const tabStocks = stocksByTab[activeTab] || [];
  const tabCoCodes = tabStocks.map(stockCoCode).filter(Boolean);
  const rows = tabStocks.map((stock) =>
    toRow(stock, quotes[stockCoCode(stock)]),
  );
  // While managing, every tab's stocks need a name, not only the open tab's.
  const quoteCoCodes = managing
    ? tabs.flatMap((tab) =>
        (stocksByTab[tab] || []).map(stockCoCode).filter(Boolean),
      )
    : tabCoCodes;
  const current = String(activeCoCode ?? "").trim();

  useEffect(() => {
    try {
      setSort(localStorage.getItem(SORT_KEY) || "");
    } catch {
      // fail silently
    }
  }, []);

  useEffect(() => {
    if (!sortOpen) return undefined;

    function handleMouseDown(event) {
      if (!sortRef.current?.contains(event.target)) setSortOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") setSortOpen(false);
    }

    document.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [sortOpen]);

  // Bootstrap's dropdown JS is not loaded, so the "Move to" menu closes here
  // on an outside click or Escape.
  useEffect(() => {
    if (!moveMenu) return undefined;

    function handleMouseDown(event) {
      if (!event.target.closest?.("[data-move-menu]")) setMoveMenu("");
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") setMoveMenu("");
    }

    document.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [moveMenu]);

  // Quotes for the open tab: new stocks and ones past QUOTE_TTL. Each quote
  // shows as soon as it arrives instead of waiting for the slowest one.
  useEffect(() => {
    const now = Date.now();
    const missing = quoteCoCodes.filter(
      (coCode) =>
        !(coCode in quoteCache) || now - quoteFetchedAt[coCode] > QUOTE_TTL,
    );
    if (!missing.length) return undefined;

    let cancelled = false;
    missing.forEach((coCode) => {
      loadQuote(coCode).then((quote) => {
        if (!cancelled) {
          setQuotes((existing) => ({ ...existing, [coCode]: quote }));
        }
      });
    });
    return () => {
      cancelled = true;
    };
  }, [quoteCoCodes.join(",")]);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) {
      setResults([]);
      setSearching(false);
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        setSearching(true);
        const response = await fetch(
          `${SEARCH_API}?q=${encodeURIComponent(text)}`,
          { cache: "no-store", headers: { Accept: "application/json" } },
        );
        const payload = await response.json().catch(() => ({}));
        if (!cancelled) {
          setResults(Array.isArray(payload?.data) ? payload.data : []);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  // Picking the active option again clears the sort.
  function updateSort(value) {
    const next = value === sort ? "" : value;
    setSort(next);
    try {
      localStorage.setItem(SORT_KEY, next);
    } catch {
      // fail silently
    }
  }

  function openTab(tab) {
    setActiveTab(tab);
    setManaging(false);
    setQuery("");
    setResults([]);
  }

  function addTab() {
    const nextTab = Math.max(...tabs) + 1;
    setExtraTabs((existing) => [...existing, nextTab]);
    openTab(nextTab);
  }

  async function addStock(stock) {
    const coCode = stockCoCode(stock);
    if (!coCode || saving) return;
    const label = stock.symbol || stock.name || "Stock";

    setQuery("");
    setResults([]);
    setSaving(true);
    try {
      const added = await addToWatchlist(
        { coCode, name: stock.name, symbol: stock.symbol },
        activeTab,
        false,
      );
      dispatch(
        noticeRequested({
          message: added
            ? `${label} added to ${tabLabel(activeTab)}.`
            : `${label} is already in ${tabLabel(activeTab)}.`,
        }),
      );
    } catch (error) {
      dispatch(
        noticeRequested({
          variant: "danger",
          message: error.message || "Unable to update your watchlist.",
        }),
      );
    } finally {
      setSaving(false);
    }
  }

  // Runs one manage action with the shared saving flag and a notice.
  async function runManageAction(action, successMessage) {
    if (saving) return;
    setSaving(true);
    try {
      const message = await action();
      dispatch(noticeRequested({ message: message || successMessage }));
    } catch (error) {
      dispatch(
        noticeRequested({
          variant: "danger",
          message: error.message || "Unable to update your watchlist.",
        }),
      );
    } finally {
      setSaving(false);
    }
  }

  function removeStock(coCode, tab, label) {
    runManageAction(
      () => removeFromWatchlist(coCode, tab),
      `${label} removed from ${tabLabel(tab)}.`,
    );
  }

  function moveStock(coCode, fromTab, toTab, label) {
    runManageAction(async () => {
      const added = await moveWatchlistStock(coCode, fromTab, toTab);
      return added
        ? `${label} moved to ${tabLabel(toTab)}.`
        : `${label} was already in ${tabLabel(toTab)}; removed from ${tabLabel(fromTab)}.`;
    });
  }

  // The drop spot under the pointer: a stock row (before it, or after it in
  // its lower half), or a list's header / empty note (top of that list).
  function findDropAt(x, y) {
    const target = document
      .elementFromPoint(x, y)
      ?.closest?.("[data-drop-tab]");
    if (!target) return null;
    let index = Number(target.dataset.dropIndex);
    if (target.dataset.dropRow) {
      const box = target.getBoundingClientRect();
      if (y > box.top + box.height / 2) index += 1;
    }
    return { tab: Number(target.dataset.dropTab), index };
  }

  // Pointer events, not the HTML drag API, so dragging also works on phones.
  function startDrag(event, coCode, fromTab, label) {
    if (saving || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture?.(event.pointerId);
    setMoveMenu("");
    setDrag({ coCode, tab: fromTab });

    const update = (moveEvent) => {
      const next = findDropAt(moveEvent.clientX, moveEvent.clientY);
      dropAtRef.current = next;
      setDropAt(next);
      // Scroll the list while dragging near its top or bottom edge.
      const list = listRef.current;
      const box = list?.getBoundingClientRect();
      if (box && moveEvent.clientY < box.top + 40) list.scrollBy(0, -12);
      else if (box && moveEvent.clientY > box.bottom - 40) list.scrollBy(0, 12);
    };
    const finish = (commit) => () => {
      handle.removeEventListener("pointermove", update);
      handle.removeEventListener("pointerup", drop);
      handle.removeEventListener("pointercancel", cancel);
      const target = dropAtRef.current;
      dropAtRef.current = null;
      setDrag(null);
      setDropAt(null);
      if (commit && target)
        dropStock(coCode, fromTab, target.tab, target.index, label);
    };
    const drop = finish(true);
    const cancel = finish(false);

    handle.addEventListener("pointermove", update);
    handle.addEventListener("pointerup", drop);
    handle.addEventListener("pointercancel", cancel);
  }

  function dropStock(coCode, fromTab, toTab, index, label) {
    const from = (stocksByTab[fromTab] || []).findIndex(
      (stock) => stockCoCode(stock) === coCode,
    );
    // Dropped where it already is
    if (fromTab === toTab && (index === from || index === from + 1)) return;
    runManageAction(
      () => placeWatchlistStock(coCode, fromTab, toTab, index),
      fromTab === toTab
        ? `${label} moved.`
        : `${label} moved to ${tabLabel(toTab)}.`,
    );
  }

  function clearTab(tab) {
    if (!window.confirm(`Remove all stocks from ${tabLabel(tab)}?`)) return;
    runManageAction(() => clearWatchlistTab(tab), `${tabLabel(tab)} cleared.`);
  }

  // Signed-out users sign in first; signed-in users add from the search box.
  function startAdding() {
    if (!signedIn) {
      window.dispatchEvent(new Event("ep:open-login"));
      return;
    }
    if (
      (user?.source === "google" || user?.socialProvider === "google") &&
      !user?.mobile
    ) {
      window.dispatchEvent(new Event("ep:open-login"));
      return;
    }
    searchRef.current?.focus();
  }

  return (
    <section
      className={`overflow-hidden d-flex flex-column ${
        fill ? "h-100" : "border rounded-3"
      }`}
      // Same height whatever the list holds: the screen below the sticky bars.
      style={
        fill
          ? undefined
          : {
              height: "calc(100vh - var(--sticky-offset, 8px) - 8px)",
              minHeight: 420,
            }
      }
      aria-label="Watchlist"
    >
      {/* Header: shaded like the market tables' header row */}
      <div
        className="d-flex flex-shrink-0 align-items-center justify-content-between py-1 px-3 border-bottom"
        style={{ backgroundColor: "var(--table-header-bg)" }}
      >
        {/* Watchlist page turned off for now; title no longer links to it.
            `h6` opts out of the share-price page's big h2 rule. */}
        <h2 className="h6 small fw-semibold text-body-emphasis mb-0 text-nowrap">
          Watchlist
        </h2>
        {onClose ? (
          <button
            type="button"
            className="btn btn-sm border-0 btn-outline-secondary py-0 px-1 small flex-shrink-0"
            onClick={onClose}
            aria-label="Close watchlist"
            title="Close watchlist"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="d-flex flex-shrink-0 align-items-center gap-2 px-3 border-bottom">
        <TabNav
          items={[
            { key: "market-today", label: "Market", href: "/market-today" },
            ...tabs.map((tab) => ({ key: tab, label: String(tab) })),
          ]}
          activeKey={activeTab}
          onSelect={openTab}
          ariaLabel="Watchlist tabs"
          variant="underline"
          compact
          className="flex-grow-1 hide-scrollbar"
        />
        <button
          type="button"
          className="btn btn-sm border-0 btn-outline-secondary py-0 px-1 small flex-shrink-0"
          onClick={addTab}
          disabled={!signedIn || saving}
          aria-label="Create new watchlist"
          title="Create new watchlist"
        >
          <i className="fa-solid fa-plus" aria-hidden="true" />
        </button>
      </div>

      <div
        className={`position-relative flex-shrink-0 p-2 border-bottom${managing ? " d-none" : ""}`}
      >
        <div className="d-flex align-items-center gap-2">
          <div className="input-group input-group-sm flex-grow-1">
            <span className="input-group-text border-end-0">
              <i
                className="fa-solid fa-magnifying-glass text-secondary"
                aria-hidden="true"
              />
            </span>
            <input
              ref={searchRef}
              // Plain text: the browser's own clear button is missing on
              // some phones, so ours below shows everywhere
              type="text"
              enterKeyHint="search"
              className={`form-control border-start-0 shadow-none${
                searching || saving || query ? " border-end-0" : ""
              }`}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search & add stocks"
              aria-label="Search and add stocks to watchlist"
              autoComplete="off"
              disabled={!signedIn || saving}
            />
            {searching || saving ? (
              <span
                className={`input-group-text bg-body${
                  query ? " border-start-0 border-end-0" : " border-start-0"
                }`}
              >
                <span
                  className="spinner-border spinner-border-sm text-primary"
                  role="status"
                />
              </span>
            ) : null}
            {query ? (
              <button
                type="button"
                className="input-group-text bg-body text-secondary border-start-0"
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}
                disabled={saving}
                aria-label="Clear search"
                title="Clear"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div ref={sortRef} className="flex-shrink-0">
            <button
              type="button"
              className={`btn btn-sm ${sort ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => setSortOpen((open) => !open)}
              disabled={!signedIn}
              aria-label="Sort watchlist"
              aria-expanded={sortOpen}
              title="Sort watchlist"
            >
              <i className="fa-solid fa-filter" aria-hidden="true" />
            </button>

            {sortOpen && !results.length ? (
              <div
                className="position-absolute start-0 end-0 mx-2 mt-1 p-3 bg-body border rounded-3 shadow-sm d-grid gap-3"
                style={{ zIndex: POPOVER_Z_INDEX }}
              >
                {WATCHLIST_SORTS.map(({ label, field }) => (
                  <fieldset className="border-0 m-0 p-0" key={field}>
                    <legend className="small fw-semibold text-body-emphasis mb-2 float-none w-auto">
                      {label}
                    </legend>
                    <div
                      className="d-grid"
                      style={{ gridTemplateColumns: "1fr 1fr" }}
                    >
                      {SORT_DIRECTIONS.map(
                        ({ label: directionLabel, direction }) => {
                          const value = `${field}:${direction}`;
                          return (
                            <label
                              className="form-check small text-body-secondary mb-0"
                              key={direction}
                            >
                              <input
                                className="form-check-input"
                                type="checkbox"
                                checked={sort === value}
                                onChange={() => updateSort(value)}
                              />
                              <span className="form-check-label">
                                {directionLabel}
                              </span>
                            </label>
                          );
                        },
                      )}
                    </div>
                  </fieldset>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {results.length ? (
          <ul
            className="list-unstyled mb-0 position-absolute start-0 end-0 mx-2 mt-1 bg-body border rounded-3 shadow-sm overflow-auto"
            style={{ zIndex: POPOVER_Z_INDEX, maxHeight: 260 }}
          >
            {results.map((stock, index) => {
              const added = tabCoCodes.includes(stockCoCode(stock));
              return (
                <li
                  key={stock.id || stockCoCode(stock)}
                  className={
                    index !== results.length - 1 ? "border-bottom" : ""
                  }
                >
                  <button
                    type="button"
                    className="btn btn-sm w-100 border-0 rounded-0 d-flex align-items-center justify-content-between gap-2 text-start px-3 py-2"
                    onClick={() => addStock(stock)}
                    disabled={added || !stockCoCode(stock)}
                  >
                    <span className="text-truncate" style={{ minWidth: 0 }}>
                      <span
                        className="d-block fw-semibold text-body-emphasis"
                        style={{ fontSize: "12px" }}
                      >
                        {stock.symbol || stock.name}
                      </span>
                      <span className="d-block text-secondary small text-truncate">
                        {stock.name}
                      </span>
                    </span>
                    <span className="small text-primary flex-shrink-0">
                      {added ? (
                        "Added"
                      ) : (
                        <i className="fa-solid fa-plus" aria-label="Add" />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>

      {/* Column header kept outside the scrolling area, so only the stock
          rows scroll. Both parts reserve the scrollbar's space, so "CMP"
          stays above the prices. */}
      <div ref={listRef} className="flex-grow-1 overflow-auto hide-scrollbar">
        {!signedIn ? (
          <WatchlistEmptyState
            message="Sign in to create your watchlist. Click on “Add Stocks” to start tracking your favourite stocks."
            onAdd={startAdding}
          />
        ) : !loaded && loadError ? (
          loadError === "Please update your profile to use your watchlist." ? (
            <ProfileRequiredWatchlistState />
          ) : (
            <div className="h-100 d-flex flex-column align-items-center justify-content-center gap-2 px-3 text-center small">
              <span className="text-danger">{loadError}</span>
              <Link href="/user/profile" className="btn btn-sm btn-primary">
                Update profile
              </Link>
            </div>
          )
        ) : !loaded ? (
          <div className="h-100 d-flex align-items-center justify-content-center small text-secondary">
            Loading watchlist...
          </div>
        ) : managing ? (
          <div
            aria-label="Manage watchlists"
            className={drag ? "user-select-none" : ""}
          >
            {tabs.map((tab) => {
              const stocks = stocksByTab[tab] || [];
              const dropHere = (index) =>
                drag && dropAt?.tab === tab && dropAt.index === index;
              return (
                <section className="border-bottom" key={tab}>
                  <div
                    className={`d-flex align-items-center justify-content-between gap-2 px-3 py-2 ${
                      drag && dropAt?.tab === tab
                        ? "bg-primary-subtle"
                        : "bg-body-tertiary"
                    }`}
                    data-drop-tab={tab}
                    data-drop-index={0}
                  >
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 fw-semibold text-body-emphasis text-decoration-none d-inline-flex align-items-center gap-2"
                      onClick={() => {
                        openTab(tab);
                        setManaging(false);
                      }}
                      title={`Open ${tabLabel(tab)}`}
                    >
                      {tabLabel(tab)}
                      <span className="badge rounded-pill text-bg-secondary">
                        {stocks.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger border-0 py-0"
                      onClick={() => clearTab(tab)}
                      disabled={!stocks.length || saving}
                    >
                      Clear all
                    </button>
                  </div>
                  {stocks.length ? (
                    <ul className="list-unstyled mb-0">
                      {stocks.map((stock, index) => {
                        const coCode = stockCoCode(stock);
                        const row = toRow(stock, quotes[coCode]);
                        const label = row.symbol || row.name || "Stock";
                        const otherTabs = tabs.filter((item) => item !== tab);
                        const dragging =
                          drag?.coCode === coCode && drag.tab === tab;
                        return (
                          <li
                            className={`d-flex align-items-center gap-2 pe-3 py-2 ${
                              dropHere(index)
                                ? "border-top border-primary border-2"
                                : "border-top"
                            }${dragging ? " opacity-50 bg-body-secondary" : ""}`}
                            key={coCode}
                            data-drop-tab={tab}
                            data-drop-index={index}
                            data-drop-row="true"
                          >
                            <button
                              type="button"
                              className="btn btn-sm border-0 text-secondary px-2 flex-shrink-0"
                              style={{ touchAction: "none", cursor: "grab" }}
                              onPointerDown={(event) =>
                                startDrag(event, coCode, tab, label)
                              }
                              disabled={saving}
                              aria-label={`Drag to move ${label}`}
                              title="Drag to move"
                            >
                              <i
                                className="fa-solid fa-grip-vertical"
                                aria-hidden="true"
                              />
                            </button>
                            <span className="flex-grow-1 overflow-hidden lh-sm">
                              <span className="d-block fw-bold small text-truncate">
                                {row.symbol || row.name || coCode}
                              </span>
                              <small className="d-block text-secondary text-truncate">
                                {row.name}
                              </small>
                            </span>
                            {otherTabs.length ? (
                              <div
                                className="dropdown flex-shrink-0"
                                data-move-menu
                              >
                                <button
                                  type="button"
                                  className={`btn btn-sm border-0 ${
                                    moveMenu === `${tab}:${coCode}`
                                      ? "btn-primary"
                                      : "btn-outline-secondary"
                                  }`}
                                  onClick={() =>
                                    setMoveMenu((open) =>
                                      open === `${tab}:${coCode}`
                                        ? ""
                                        : `${tab}:${coCode}`,
                                    )
                                  }
                                  disabled={saving}
                                  aria-expanded={
                                    moveMenu === `${tab}:${coCode}`
                                  }
                                  aria-label={`Move ${label} to another watchlist`}
                                  title="Move to another watchlist"
                                >
                                  <i
                                    className="fa-solid fa-right-left"
                                    aria-hidden="true"
                                  />
                                </button>
                                {moveMenu === `${tab}:${coCode}` ? (
                                  <ul className="dropdown-menu show shadow-sm top-100 end-0 mt-1">
                                    <li>
                                      <h6 className="dropdown-header">
                                        Move {label} to
                                      </h6>
                                    </li>
                                    {otherTabs.map((item) => {
                                      const target = stocksByTab[item] || [];
                                      const already = target.some(
                                        (entry) =>
                                          stockCoCode(entry) === coCode,
                                      );
                                      return (
                                        <li key={item}>
                                          <button
                                            type="button"
                                            className="dropdown-item d-flex align-items-center justify-content-between gap-3 small"
                                            onClick={() => {
                                              setMoveMenu("");
                                              moveStock(
                                                coCode,
                                                tab,
                                                item,
                                                label,
                                              );
                                            }}
                                            disabled={already}
                                          >
                                            {tabLabel(item)}
                                            {already ? (
                                              <i
                                                className="fa-solid fa-check text-success"
                                                aria-label="Already added"
                                              />
                                            ) : (
                                              <span className="badge rounded-pill text-bg-light border">
                                                {target.length}
                                              </span>
                                            )}
                                          </button>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                ) : null}
                              </div>
                            ) : null}
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger border-0 flex-shrink-0"
                              onClick={() => removeStock(coCode, tab, label)}
                              disabled={saving}
                              aria-label={`Remove ${label} from ${tabLabel(tab)}`}
                              title="Remove"
                            >
                              <i
                                className="fa-regular fa-trash-can"
                                aria-hidden="true"
                              />
                            </button>
                          </li>
                        );
                      })}
                      {/* Drop line after the last stock */}
                      {dropHere(stocks.length) ? (
                        <li
                          className="border-top border-primary border-2"
                          aria-hidden="true"
                        />
                      ) : null}
                    </ul>
                  ) : (
                    <p
                      className={`small px-3 py-2 mb-0 ${
                        dropHere(0)
                          ? "text-primary border-top border-primary border-2"
                          : "text-secondary"
                      }`}
                      data-drop-tab={tab}
                      data-drop-index={0}
                    >
                      {dropHere(0)
                        ? "Drop here to add"
                        : "No stocks in this watchlist."}
                    </p>
                  )}
                </section>
              );
            })}
          </div>
        ) : rows.length ? (
          <CommonTable
            columns={WATCHLIST_COLUMNS}
            data={sortRows(rows, sort).map((row) => ({
              ...row,
              id: row.coCode,
              selected: row.coCode === current,
            }))}
            caption={`${tabLabel(activeTab)} stocks`}
            rowClassName={(row) => (row.selected ? "table-active" : "")}
            containerClassName="border-0 rounded-0"
            tableClassName="w-100"
            hideHeader
            compactMobile={false}
            syncPaginationWithUrl={false}
          />
        ) : (
          <WatchlistEmptyState
            message="This watchlist is empty. Click on “Add Stocks” or search above to add items in watchlist."
            onAdd={startAdding}
          />
        )}
      </div>

      {signedIn && loaded ? (
        <div className="d-flex flex-shrink-0 align-items-center gap-2 px-3 py-2 border-top">
          <span
            className="d-inline-flex align-items-center justify-content-center flex-shrink-0 rounded-3 bg-primary bg-opacity-10 text-primary"
            style={{ width: 36, height: 36, "--bs-border-radius-lg": "0.5rem" }}
            aria-hidden="true"
          >
            <i className="fa-solid fa-layer-group" />
          </span>
          <div className="flex-grow-1 lh-sm" style={{ minWidth: 0 }}>
            <span className="d-block fw-semibold text-body-emphasis small">
              {rows.length} {rows.length === 1 ? "Stock" : "Stocks"}
            </span>
            <small className="d-block text-secondary">In your watchlist</small>
          </div>
          {/* Manages every watchlist right here (the watchlist page is off). */}
          <button
            type="button"
            className={`btn btn-sm ${managing ? "btn-primary" : "btn-outline-primary"} d-inline-flex align-items-center gap-2 flex-shrink-0`}
            onClick={() => {
              setManaging((open) => !open);
              setSortOpen(false);
              setQuery("");
              setResults([]);
            }}
            aria-pressed={managing}
          >
            {managing ? (
              <>
                <i className="fa-solid fa-check small" aria-hidden="true" />
                Done
              </>
            ) : (
              <>
                <i className="fa-solid fa-sliders small" aria-hidden="true" />
                Manage
              </>
            )}
          </button>
        </div>
      ) : null}
    </section>
  );
}

// Tab on the left edge of the screen that opens the watchlist sidebar while it
// is closed (tablet and up). Place it anywhere inside WatchlistLayout.
// Sticky: once its spot scrolls up to the sticky bars (site header and stock
// section nav), it stays fixed just below them at the same left position, and
// returns to its spot on scroll back. Its spot keeps its size meanwhile so the
// row beside it does not move.
export function WatchlistPopupButton() {
  const { openPopup, closed, showSidebar } = useContext(OpenPopupContext);
  // spot: takes no height, so the button adds no space to the page; the
  // button hangs above it (overlapping what follows by WATCHLIST_BUTTON_DROP).
  const spotRef = useRef(null);
  const tabRef = useRef(null);
  // stuck: top (px) while fixed below the bars, else null.
  // bleed: page padding left of the spot; the button is pulled across it so
  // it sits flush against the left edge of the screen as a tab.
  const [stuck, setStuck] = useState(null);
  const [bleed, setBleed] = useState(0);

  useEffect(() => {
    const spot = spotRef.current;
    if (!spot) return undefined;

    const bars = WATCHLIST_BUTTON_OFFSET_SELECTORS.map((selector) =>
      document.querySelector(selector),
    ).filter(Boolean);
    let frame = 0;

    function update() {
      frame = 0;
      // The header slides away on scroll down ("header-hidden")
      const offset =
        bars.reduce(
          (total, bar) =>
            total +
            (bar.classList.contains("header-hidden") ? 0 : bar.offsetHeight),
          0,
        ) + 8;
      const rect = spot.getBoundingClientRect();
      const height = tabRef.current?.offsetHeight ?? 0;

      setBleed(Math.max(rect.left, 0));
      // Sticks once the button's top reaches the bars
      setStuck(
        height && rect.top - height < offset
          ? offset + WATCHLIST_BUTTON_DROP
          : null,
      );
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const classObserver = new MutationObserver(schedule);
    bars.forEach((bar) =>
      classObserver.observe(bar, {
        attributes: true,
        attributeFilter: ["class"],
      }),
    );

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      classObserver.disconnect();
    };
  }, [closed]);

  return (
    // Tablet and up only; phones use WatchlistPhoneButton in the breadcrumb row
    <span ref={spotRef} className="d-none position-relative">
      <span
        ref={tabRef}
        className={`d-inline-flex ${stuck ? "position-fixed" : "position-absolute"}`}
        style={{
          // Above page content (cards later in the page would otherwise cover
          // it while stuck), below the site header (1200)
          zIndex: 1100,
          ...(stuck !== null
            ? { top: 132, left: 0 }
            : { bottom: -WATCHLIST_BUTTON_DROP, left: -bleed }),
        }}
      >
        {closed ? (
          <button
            type="button"
            className="btn btn-sm btn-primary rounded-start-0 d-inline-flex align-items-center gap-1 flex-shrink-0 text-nowrap"
            onClick={showSidebar}
            aria-label="Show watchlist"
            title="Show watchlist"
          >
            <i className="fa-solid fa-layer-group" aria-hidden="true" />
            Watchlist
          </button>
        ) : null}
      </span>
    </span>
  );
}

// Phone-only button that opens the watchlist popup; it sits in the breadcrumb
// row. Place it inside WatchlistLayout.
export function WatchlistPhoneButton() {
  const { openPopup } = useContext(OpenPopupContext);

  return (
    <button
      type="button"
      className="btn btn-sm btn-primary d-none flex-shrink-0"
      onClick={openPopup}
      aria-label="Open watchlist"
      title="Open watchlist"
    >
      <i className="fa-solid fa-layer-group" aria-hidden="true" />
    </button>
  );
}

// Sticky bars on the share price page that the watchlist button stays below
// How far (px) the watchlist button sits below its spot, in place and while
// stuck; it overlaps the top edge of the stock card. Change this to move it.
const WATCHLIST_BUTTON_DROP = 12;

const WATCHLIST_BUTTON_OFFSET_SELECTORS = [
  ".site-header",
  ".stock-section-nav-wrap",
];

// Page row with the closable watchlist beside its content. The content takes
// the full width while the watchlist is closed, and the choice carries across
// stock pages. Phones get the watchlist in a popup instead.
export function WatchlistLayout({
  activeCoCode,
  offsetSelectors,
  openByDefault = false,
  children,
}) {
  const [closed, setClosed] = useState(!openByDefault);
  // Phone offcanvas: `popupOpen` keeps it mounted, `popupShown` adds
  // Bootstrap's "show" class one frame later so it slides in (and is removed
  // first on close so it slides out). Bootstrap's JS is not loaded.
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupShown, setPopupShown] = useState(false);
  const closeTimerRef = useRef(0);

  function openPopup() {
    window.clearTimeout(closeTimerRef.current);
    setPopupOpen(true);
  }

  function closePopup() {
    setPopupShown(false);
    window.clearTimeout(closeTimerRef.current);
    // Bootstrap's offcanvas transition is 0.3s
    closeTimerRef.current = window.setTimeout(() => setPopupOpen(false), 300);
  }

  useEffect(() => {
    if (!popupOpen) return undefined;
    const frame = window.requestAnimationFrame(() => setPopupShown(true));
    return () => window.cancelAnimationFrame(frame);
  }, [popupOpen]);

  useEffect(() => () => window.clearTimeout(closeTimerRef.current), []);

  // Closed by default; stays open only once the user has opened it.
  useEffect(() => {
    try {
      const savedClosed = localStorage.getItem(CLOSED_KEY);
      setClosed(savedClosed === null ? !openByDefault : savedClosed !== "0");
    } catch {
      // fail silently
    }
  }, [openByDefault]);

  // Account menu links here to open the watchlist directly on Market Today.
  useEffect(() => {
    if (
      new URLSearchParams(window.location.search).get("watchlist") !== "open"
    ) {
      return;
    }

    updateClosed(false);
    if (window.matchMedia("(max-width: 767.98px)").matches) openPopup();
  }, []);

  useEffect(() => {
    if (!popupOpen) return undefined;

    const { body } = document;
    const previousBodyOverflow = body.style.overflow;
    body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") closePopup();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      body.style.overflow = previousBodyOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [popupOpen]);

  function updateClosed(next) {
    setClosed(next);
    try {
      localStorage.setItem(CLOSED_KEY, next ? "1" : "0");
    } catch {
      // fail silently
    }
  }

  return (
    <OpenPopupContext.Provider
      value={{
        openPopup,
        closed,
        showSidebar: () => updateClosed(false),
      }}
    >
      <div className="row gx-2 gy-3 align-items-start">
        {closed ? null : (
          <StickySidebar
            className="d-none col-12 col-xl-3 order-2 order-xl-1"
            offsetSelectors={offsetSelectors}
            gap={8}
          >
            <WatchlistSidebar
              activeCoCode={activeCoCode}
              onClose={() => updateClosed(true)}
            />
          </StickySidebar>
        )}

        <div className="col-12 order-1">
          {children}
        </div>
      </div>

      {/* Phones: Bootstrap offcanvas sliding in from the left. Both layers sit
          above the site header (z-index 1200) and the stock section nav. */}
      {popupOpen ? (
        <div className="d-none">
          <div
            className={`offcanvas-backdrop fade${popupShown ? " show" : ""}`}
            style={{ zIndex: 1290 }}
            onClick={closePopup}
            aria-hidden="true"
          />
          <div
            className={`offcanvas offcanvas-start${popupShown ? " show" : ""}`}
            style={{ zIndex: 1300 }}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Watchlist"
          >
            <WatchlistSidebar
              activeCoCode={activeCoCode}
              onClose={closePopup}
              fill
            />
          </div>
        </div>
      ) : null}
    </OpenPopupContext.Provider>
  );
}

function WatchlistEmptyState({ message, onAdd }) {
  return (
    <div className="h-100 d-flex flex-column align-items-center justify-content-center gap-2 text-center px-4 py-4">
      <EmptyWatchlistIllustration />
      <h3 className="fs-6 fw-bold text-body-emphasis mt-2 mb-0">Add Stocks</h3>
      <p className="small text-secondary mb-2">{message}</p>
      <button
        type="button"
        className="btn btn-sm btn-outline-primary fw-semibold text-uppercase px-3"
        onClick={onAdd}
      >
        Add Stocks
      </button>
    </div>
  );
}

function ProfileRequiredWatchlistState() {
  return (
    <div className="h-100 d-flex flex-column align-items-center justify-content-center gap-2 text-center px-4 py-4">
      <EmptyWatchlistIllustration />
      <h3 className="fs-6 fw-bold text-body-emphasis mt-2 mb-0">Add Stocks</h3>
      <p className="small text-secondary mb-2">
        Complete your profile to unlock your personalised watchlist and track
        your favourite stocks.
      </p>
      <button
        type="button"
        className="btn btn-sm btn-outline-primary fw-semibold text-uppercase px-3"
        onClick={() => window.dispatchEvent(new Event("ep:open-login"))}
      >
        Complete Profile
      </button>
    </div>
  );
}

// Stacked report sheets with a rising bar chart.
function EmptyWatchlistIllustration() {
  return (
    <svg width="132" height="112" viewBox="0 0 132 112" aria-hidden="true">
      <circle
        cx="8"
        cy="22"
        r="2.5"
        fill="none"
        stroke="#5b6cff"
        strokeWidth="1.2"
      />
      <path
        d="M120 24l3.5 6h-7z"
        fill="none"
        stroke="#5b6cff"
        strokeWidth="1.2"
      />
      <rect
        x="4"
        y="80"
        width="5"
        height="5"
        rx="1"
        fill="none"
        stroke="#f5a623"
        strokeWidth="1.2"
        transform="rotate(45 6.5 82.5)"
      />
      <rect
        x="18"
        y="20"
        width="62"
        height="78"
        rx="4"
        fill="#dde3ee"
        transform="rotate(-12 49 59)"
      />
      <rect
        x="54"
        y="16"
        width="62"
        height="78"
        rx="4"
        fill="#e9edf5"
        transform="rotate(8 85 55)"
      />
      <rect
        x="32"
        y="8"
        width="66"
        height="90"
        rx="4"
        fill="#ffffff"
        stroke="#d5dbe7"
      />
      <rect x="40" y="16" width="50" height="42" rx="2" fill="#f2f5fb" />
      <rect x="49" y="40" width="6" height="12" rx="1" fill="#f5a623" />
      <rect x="59" y="34" width="6" height="18" rx="1" fill="#5b6cff" />
      <rect x="69" y="38" width="6" height="14" rx="1" fill="#5b6cff" />
      <rect x="79" y="30" width="6" height="22" rx="1" fill="#5b6cff" />
      <path
        d="M47 36l11-8 8 5 15-12"
        fill="none"
        stroke="#5b6cff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M77 21h5v5"
        fill="none"
        stroke="#5b6cff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="40" y="64" width="38" height="3" rx="1.5" fill="#dfe4ee" />
      <rect x="40" y="71" width="28" height="3" rx="1.5" fill="#dfe4ee" />
      <rect x="40" y="80" width="50" height="12" rx="2" fill="#e6e9fb" />
      <circle cx="96" cy="88" r="13" fill="#ffffff" stroke="#d5dbe7" />
      <path d="M96 88V77a11 11 0 0 1 10 15z" fill="#3f51e0" />
    </svg>
  );
}
