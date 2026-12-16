"use client";

import { useEffect, useState } from "react";
import {
  getWatchlist,
  removeWatchlistStock,
  saveWatchlistTab,
} from "../lib/services/auth-service";
import { normalizeWatchlistTabs, syncWatchlist } from "./watchlist-button";
import AccountMenu from "./AccountMenu";

const SEARCH_API = "/api/stocks/search";
const DEFAULT_TABS = [1, 2, 3];

function tabLabel(tab) {
  return tab === DEFAULT_TABS[0] ? "My Watchlist" : `Watchlist ${tab}`;
}

function stockKey(stock) {
  return String(
    stock?.id || stock?.coCode || stock?.symbol || stock?.name || "",
  );
}

function stockCoCode(stock) {
  return String(stock?.coCode || "").trim();
}

export default function UserWatchlist() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [stocksByTab, setStocksByTab] = useState({});
  const [activeTab, setActiveTab] = useState(1);
  const [searching, setSearching] = useState(false);
  const [loadingWatchlist, setLoadingWatchlist] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Set once the saved watchlist has loaded; before that there is nothing to share.
  const [loaded, setLoaded] = useState(false);

  const selectedStocks = stocksByTab[activeTab] || [];
  const tabs = Array.from(
    new Set([...DEFAULT_TABS, ...Object.keys(stocksByTab).map(Number)]),
  ).sort((a, b) => a - b);

  useEffect(() => {
    let cancelled = false;

    async function loadWatchlist() {
      try {
        setLoadingWatchlist(true);
        setError("");
        const response = await getWatchlist();
        if (!response?.ok)
          throw new Error(
            response?.message || "Unable to load your watchlist.",
          );
        if (!cancelled) {
          setStocksByTab(normalizeWatchlistTabs(response.data).stocksByTab);
          setLoaded(true);
        }
      } catch (caughtError) {
        if (!cancelled)
          setError(caughtError.message || "Unable to load your watchlist.");
      } finally {
        if (!cancelled) setLoadingWatchlist(false);
      }
    }

    loadWatchlist();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep the shared watchlist (sidebar, buttons) in step with this page.
  useEffect(() => {
    if (loaded) syncWatchlist(stocksByTab);
  }, [stocksByTab, loaded]);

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
        setError("");
        const response = await fetch(
          `${SEARCH_API}?q=${encodeURIComponent(text)}`,
          {
            cache: "no-store",
            headers: { Accept: "application/json" },
          },
        );
        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error("Unable to search stocks right now.");
        }

        if (!cancelled) {
          setResults(Array.isArray(payload?.data) ? payload.data : []);
        }
      } catch (caughtError) {
        if (!cancelled) {
          setResults([]);
          setError(caughtError.message || "Unable to search stocks right now.");
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const saveTab = async (tab, stocks, options) => {
    const response = await saveWatchlistTab(
      tab,
      stocks.map((stock) => ({ coCode: stockCoCode(stock) })),
      options,
    );
    if (!response?.ok)
      throw new Error(response?.message || "Unable to save your watchlist.");
  };

  const updateTabStocks = async (nextStocks) => {
    const previousStocks = selectedStocks;
    setStocksByTab((current) => ({ ...current, [activeTab]: nextStocks }));
    setSaving(true);
    setError("");
    try {
      await saveTab(activeTab, nextStocks);
    } catch (caughtError) {
      setStocksByTab((current) => ({
        ...current,
        [activeTab]: previousStocks,
      }));
      setError(caughtError.message || "Unable to save your watchlist.");
    } finally {
      setSaving(false);
    }
  };

  // Adds the next tab number and opens it. The tab is saved once a stock is added to it.
  const addTab = () => {
    const nextTab = Math.max(...tabs) + 1;
    setStocksByTab((current) => ({ ...current, [nextTab]: [] }));
    setActiveTab(nextTab);
    setQuery("");
    setResults([]);
  };

  // Removes an added tab (2 and above) using the API's soft-delete flag.
  const removeTab = async (tab) => {
    const stocks = stocksByTab[tab] || [];
    if (
      stocks.length &&
      !window.confirm(
        `Remove ${tabLabel(tab)} and its ${stocks.length} stock(s)?`,
      )
    )
      return;

    const previousStocksByTab = stocksByTab;
    setStocksByTab((current) => {
      const next = { ...current };
      delete next[tab];
      return next;
    });
    if (activeTab === tab) setActiveTab(DEFAULT_TABS[0]);
    setQuery("");
    setResults([]);

    setSaving(true);
    setError("");
    try {
      await saveTab(tab, [], { isDeleted: true });
    } catch (caughtError) {
      setStocksByTab(previousStocksByTab);
      setError(caughtError.message || "Unable to remove this tab.");
    } finally {
      setSaving(false);
    }
  };

  const selectStock = async (stock) => {
    const coCode = stockCoCode(stock);
    if (!coCode || selectedStocks.some((item) => stockCoCode(item) === coCode))
      return;
    setQuery("");
    setResults([]);
    await updateTabStocks([...selectedStocks, stock]);
  };

  const removeSelectedStock = async (stock) => {
    const key = stockKey(stock);
    const coCode = stockCoCode(stock);
    if (!coCode) return;

    const previousStocks = selectedStocks;
    const nextStocks = selectedStocks.filter((item) => stockKey(item) !== key);
    setStocksByTab((current) => ({ ...current, [activeTab]: nextStocks }));
    setSaving(true);
    setError("");

    try {
      const response = await removeWatchlistStock(activeTab, coCode);
      if (!response?.ok)
        throw new Error(response?.message || "Unable to remove this stock.");
    } catch (caughtError) {
      setStocksByTab((current) => ({
        ...current,
        [activeTab]: previousStocks,
      }));
      setError(caughtError.message || "Unable to remove this stock.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container py-3 py-lg-4 mb-5">
      <div className="row g-3 g-lg-4 justify-content-center align-items-start">
        <AccountMenu active="watchlist" />

        <main className="col-12 col-lg-8">
          <div className="border rounded-4 shadow-sm">
            {/* Header */}
            <div className="d-flex flex-wrap align-items-center gap-3 px-3 px-sm-4 py-3 border-bottom">
              <span
                className="rounded-circle bg-primary-subtle text-primary fs-5 d-inline-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: 52, height: 52 }}
                aria-hidden="true"
              >
                <i className="fa-solid fa-bookmark" />
              </span>
              <div className="flex-grow-1" style={{ minWidth: 0 }}>
                <h1 className="h5 fw-bold mb-1">My Watchlist</h1>
                <p className="small text-body-secondary mb-0">
                  Search and select stocks you want to track.
                </p>
              </div>
              {selectedStocks.length ? (
                <span className="badge rounded-pill border bg-body-tertiary text-body-secondary fw-semibold px-3 py-2">
                  <span className="text-body fw-bold">
                    {selectedStocks.length}
                  </span>{" "}
                  stocks
                </span>
              ) : null}
            </div>

            {/* Tabs */}
            <div
              className="d-flex align-items-end gap-1 px-2 px-sm-3 pt-2 border-bottom overflow-x-auto text-nowrap"
              style={{ scrollbarWidth: "none" }}
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab;
                const count = (stocksByTab[tab] || []).length;
                return (
                  <div
                    key={tab}
                    className={`d-flex align-items-center flex-shrink-0 border-bottom border-2 ${
                      isActive ? "border-primary" : ""
                    }`}
                    // Inactive tabs keep the underline space so nothing shifts
                    style={{
                      marginBottom: -1,
                      ...(isActive ? {} : { borderColor: "transparent" }),
                    }}
                  >
                    <button
                      type="button"
                      className={`btn border-0 rounded-0 d-inline-flex align-items-center gap-2 px-2 px-sm-3 py-2 fw-semibold ${
                        isActive ? "text-primary" : "text-body-secondary"
                      }`}
                      onClick={() => {
                        setActiveTab(tab);
                        setQuery("");
                        setResults([]);
                      }}
                      disabled={saving}
                      aria-current={isActive ? "true" : undefined}
                    >
                      {tabLabel(tab)}
                      <span
                        className={`badge rounded-pill ${
                          isActive
                            ? "bg-primary-subtle text-primary"
                            : "bg-body-secondary text-body-secondary"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                    {DEFAULT_TABS.includes(tab) ? null : (
                      <button
                        type="button"
                        className="btn btn-sm btn-link text-body-tertiary px-1 py-0 me-1"
                        onClick={() => removeTab(tab)}
                        disabled={saving}
                        aria-label={`Remove ${tabLabel(tab)}`}
                        title={`Remove ${tabLabel(tab)}`}
                      >
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary flex-shrink-0 d-inline-flex align-items-center gap-1 rounded-3 fw-semibold mb-2 ms-1"
                style={{ borderStyle: "dashed" }}
                onClick={addTab}
                disabled={saving}
                aria-label="Add watchlist tab"
                title="Add tab"
              >
                <i className="fa-solid fa-plus" aria-hidden="true" />
                New list
              </button>
              {saving ? (
                <span className="small text-body-secondary mb-2 ms-auto d-inline-flex align-items-center gap-2">
                  <span
                    className="spinner-border spinner-border-sm text-primary"
                    aria-hidden="true"
                  />
                  Saving...
                </span>
              ) : null}
            </div>

            {/* Search */}
            <div className="p-3 p-sm-4">
              {error ? (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              ) : null}

              <div className="position-relative z-3">
                <label
                  htmlFor="watchlist-stock-search"
                  className="visually-hidden"
                >
                  Search stocks
                </label>
                <div className="input-group input-group-lg">
                  <span className="input-group-text fs-6 bg-transparent text-body-emphasis rounded-start-3 border-end-0">
                    <i
                      className="fa-solid fa-magnifying-glass"
                      aria-hidden="true"
                    />
                  </span>
                  <input
                    id="watchlist-stock-search"
                    // Plain text: the browser's own clear button is missing
                    // on some phones, so ours below shows everywhere
                    type="text"
                    enterKeyHint="search"
                    className={`form-control fs-6 border-start-0 ps-0 ${
                      searching || query ? "border-end-0" : "rounded-end-3"
                    }`}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search company or symbol to add"
                    autoComplete="off"
                  />
                  {searching ? (
                    <span
                      className={`input-group-text bg-transparent border-start-0 ${
                        query ? "border-end-0" : "rounded-end-3"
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
                      className="input-group-text fs-6 bg-transparent text-body-secondary border-start-0 rounded-end-3"
                      onClick={() => {
                        setQuery("");
                        document.getElementById("watchlist-stock-search")?.focus();
                      }}
                      aria-label="Clear search"
                      title="Clear"
                    >
                      <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>

                {results.length ? (
                  <div
                    className="position-absolute start-0 end-0 mt-2 p-1 bg-body border rounded-4 shadow-lg"
                    // Solid background so the stock list never shows through
                    style={{
                      zIndex: 20,
                      maxHeight: 340,
                      overflowY: "auto",
                      backgroundColor: "var(--bs-body-bg, #fff)",
                    }}
                  >
                    <div
                      className="text-uppercase fw-bold text-body-tertiary px-2 pt-2 pb-1"
                      style={{ fontSize: 11, letterSpacing: ".06em" }}
                    >
                      Results
                    </div>
                    {results.map((stock) => {
                      const name = String(
                        stock?.name || stock?.symbol || "Unknown stock",
                      );
                      const symbol = String(stock?.symbol || "").toUpperCase();
                      const alreadySelected = selectedStocks.some(
                        (item) => stockCoCode(item) === stockCoCode(stock),
                      );
                      return (
                        <button
                          key={stockKey(stock)}
                          type="button"
                          className="btn btn-light bg-transparent border-0 w-100 d-flex align-items-center gap-3 text-start px-2 py-2 rounded-3"
                          onClick={() => selectStock(stock)}
                          disabled={
                            alreadySelected || saving || !stockCoCode(stock)
                          }
                        >
                          <span className="flex-grow-1" style={{ minWidth: 0 }}>
                            <span className="d-block small fw-semibold text-truncate">
                              {name}
                            </span>
                            {symbol ? (
                              <span className="d-block small text-body-secondary">
                                {symbol}
                              </span>
                            ) : null}
                          </span>
                          <span
                            className={`rounded-3 d-inline-flex align-items-center justify-content-center flex-shrink-0 ${
                              alreadySelected
                                ? "bg-success-subtle text-success"
                                : "bg-primary-subtle text-primary"
                            }`}
                            style={{ width: 30, height: 30 }}
                            title={alreadySelected ? "Selected" : "Select"}
                          >
                            <i
                              className={`fa-solid ${alreadySelected ? "fa-check" : "fa-plus"}`}
                              aria-hidden="true"
                            />
                            <span className="visually-hidden">
                              {alreadySelected ? "Selected" : "Select"}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Stocks in the active tab */}
            {loadingWatchlist ? (
              <p className="text-body-secondary text-center py-5 mb-0 border-top">
                <span
                  className="spinner-border spinner-border-sm text-primary me-2"
                  aria-hidden="true"
                />
                Loading watchlist...
              </p>
            ) : selectedStocks.length ? (
              <>
                <div
                  className="d-none d-sm-block px-4 py-2 bg-body-tertiary border-top text-uppercase fw-bold text-body-secondary"
                  style={{ fontSize: 11.5, letterSpacing: ".05em" }}
                >
                  Company
                </div>
                <ul className="list-unstyled mb-0">
                  {selectedStocks.map((stock) => {
                    const name = String(
                      stock?.name ||
                        stock?.coName ||
                        stock?.symbol ||
                        "Unknown stock",
                    );
                    const symbol = String(stock?.symbol || "").toUpperCase();
                    return (
                      <li
                        className="d-flex align-items-center gap-3 px-3 px-sm-4 py-3 border-top"
                        key={stockKey(stock)}
                      >
                        <span className="flex-grow-1" style={{ minWidth: 0 }}>
                          <span
                            className="d-block fw-semibold text-truncate"
                            title={name}
                          >
                            {name}
                          </span>
                          {symbol ? (
                            <span className="d-block small text-body-secondary fw-medium">
                              {symbol}
                            </span>
                          ) : null}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline-danger border-0 rounded-3 flex-shrink-0 d-inline-flex align-items-center justify-content-center p-0"
                          style={{ width: 34, height: 34 }}
                          onClick={() => removeSelectedStock(stock)}
                          disabled={saving}
                          aria-label={`Remove ${name}`}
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
                </ul>
              </>
            ) : (
              <div className="text-center px-3 py-5 border-top">
                <span
                  className="rounded-4 bg-primary-subtle text-primary fs-3 d-inline-flex align-items-center justify-content-center mb-3"
                  style={{ width: 64, height: 64 }}
                  aria-hidden="true"
                >
                  <i className="fa-regular fa-bookmark" />
                </span>
                <h2 className="h6 fw-bold mb-1">This list is empty</h2>
                <p className="small text-body-secondary mb-0">
                  Search for a stock above to select it.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
