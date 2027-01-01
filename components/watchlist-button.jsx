"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  getWatchlist,
  removeWatchlistStock,
  saveWatchlistTab,
} from "../lib/services/auth-service";
import {
  noticeRequested,
  selectAuth,
  selectIsLoginDone,
} from "../lib/store/auth-slice";

const DEFAULT_TAB = 1;
// Lists always offered in the "add to which watchlist" menu, matching the
// sidebar's default tabs
const DEFAULT_TABS = [1, 2, 3];

// One copy of the user's watchlist shared by every button and the watchlist
// sidebar, so a table of rows makes a single request. `tabs` maps
// coCode -> tab it is saved in; `stocksByTab` holds each tab's stocks.
// `activeTab` is the tab open in the watchlist sidebar, when one is on the
// page; buttons then save to and show the state of that tab.
let store = {
  tabs: new Map(),
  stocksByTab: {},
  loaded: false,
  loadError: "",
  activeTab: null,
};
let loadPromise = null;
const listeners = new Set();

function setStore(next) {
  store = { ...store, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return store;
}

export function stockCoCode(stock) {
  return String(stock?.coCode ?? "").trim();
}

function tabsFromStocks(stocksByTab) {
  const tabs = new Map();
  Object.keys(stocksByTab)
    .map(Number)
    .sort((a, b) => a - b)
    .forEach((tab) => {
      stocksByTab[tab].forEach((stock) => {
        const coCode = stockCoCode(stock);
        if (coCode && !tabs.has(coCode)) tabs.set(coCode, tab);
      });
    });
  return tabs;
}

function responseDataList(payload) {
  const candidates = [
    payload?.data?.dataList,
    payload?.dataList,
    payload?.data?.data,
    payload?.data,
    payload,
  ];
  return candidates.find(Array.isArray) || [];
}

function normalizeStock(stock) {
  if (typeof stock === "string" || typeof stock === "number") {
    return { coCode: String(stock), name: "" };
  }
  if (!stock || typeof stock !== "object") return null;
  const coCode =
    stock.coCode ??
    stock.co_code ??
    stock.Co_Code ??
    stock.stockCode ??
    stock.stock_code ??
    stock.code ??
    stock.id;
  return coCode == null ? stock : { ...stock, coCode: String(coCode) };
}

export function normalizeWatchlistTabs(payload) {
  const dataList = responseDataList(payload);
  const stocksByTab = {};

  dataList.forEach((entry) => {
    const tab = Number(entry?.tab);
    if (entry?.isDeleted === true || entry?.isDeleted === 1) return;
    const rawStocks = Array.isArray(entry?.stocks)
      ? entry.stocks
      : typeof entry?.stocks === "string"
        ? entry.stocks
            .split(",")
            .map((stock) => stock.trim())
            .filter(Boolean)
        : [];
    const stocks = rawStocks.map(normalizeStock).filter(Boolean);
    if (!Number.isInteger(tab) || tab < 1) return;
    stocksByTab[tab] = stocks;
  });

  if (!dataList.length && payload?.tab != null) {
    const tab = Number(payload.tab);
    if (Number.isInteger(tab) && tab >= 1) {
      const rawStocks = Array.isArray(payload.stocks) ? payload.stocks : [];
      stocksByTab[tab] = rawStocks.map(normalizeStock).filter(Boolean);
    }
  }

  return { tabs: tabsFromStocks(stocksByTab), stocksByTab };
}

async function fetchWatchlist() {
  const response = await getWatchlist();
  if (!response?.ok) {
    const apiMessage = String(response?.message || "");
    const isDatabaseSetupError =
      /(?:relation|table).*(?:does not exist|doesn't exist|missing)|(?:does not exist|doesn't exist).*(?:relation|table)/i.test(
        apiMessage,
      );
    const message = isDatabaseSetupError
      ? "The watchlist service is not configured yet. Please try again later."
      : response?.status === 401
        ? "Please update your profile to use your watchlist."
        : apiMessage || "Unable to load your watchlist. Please try again.";
    throw new Error(message);
  }
  const result = normalizeWatchlistTabs(response.data);
  setStore({ ...result, loaded: true, loadError: "" });
  return result;
}

// Buttons mounting together share only the pending request.
function loadWatchlist() {
  if (loadPromise) return loadPromise;
  const request = fetchWatchlist()
    .catch((error) => {
      setStore({ loadError: error?.message || "Unable to load your watchlist." });
    })
    .finally(() => {
      if (loadPromise === request) loadPromise = null;
    });
  loadPromise = request;
  return request;
}

export function retryWatchlistLoad() {
  loadPromise = null;
  setStore({ loadError: "" });
  return loadWatchlist();
}

function resetWatchlist() {
  loadPromise = null;
  if (store.loaded || store.tabs.size) {
    setStore({
      tabs: new Map(),
      stocksByTab: {},
      loaded: false,
      loadError: "",
    });
  } else if (store.loadError) {
    setStore({ loadError: "" });
  }
}

function applyTabStocks(tab, stocks) {
  const stocksByTab = { ...store.stocksByTab, [tab]: stocks };
  setStore({ stocksByTab, tabs: tabsFromStocks(stocksByTab) });
}

// The manage watchlist page keeps its own copy; it passes every change here so
// the sidebar and buttons show it without a reload.
export function syncWatchlist(stocksByTab) {
  setStore({ stocksByTab, tabs: tabsFromStocks(stocksByTab), loaded: true });
}

export function setActiveWatchlistTab(activeTab) {
  if (store.activeTab !== activeTab) setStore({ activeTab });
}

export function useWatchlistStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

// The API saves a whole tab at once, so the latest tab is read first and the
// stock appended to it. With `anyTab`, a stock saved in another tab counts as
// already added.
export async function addToWatchlist(stock, tab = DEFAULT_TAB, anyTab = true) {
  const coCode = stockCoCode(stock);
  const { tabs, stocksByTab } = await fetchWatchlist();
  const stocks = stocksByTab[tab] || [];
  const exists = anyTab
    ? tabs.has(coCode)
    : stocks.some((item) => stockCoCode(item) === coCode);
  if (exists) return false;

  const nextStocks = [...stocks, stock];
  const response = await saveWatchlistTab(tab, nextStocks);
  if (!response?.ok) {
    throw new Error(response?.message || "Unable to save your watchlist.");
  }
  applyTabStocks(tab, nextStocks);
  return true;
}

export async function removeFromWatchlist(
  coCode,
  tab = store.tabs.get(coCode),
) {
  const response = await removeWatchlistStock(tab, coCode);
  if (!response?.ok) {
    throw new Error(response?.message || "Unable to remove this stock.");
  }
  applyTabStocks(
    tab,
    (store.stocksByTab[tab] || []).filter(
      (stock) => stockCoCode(stock) !== coCode,
    ),
  );
}

// Moves a stock to another tab: saved there first, then removed from the old
// tab, so a failed save never loses it. Returns false when the target tab
// already had it (it is still removed from the old tab).
export async function moveWatchlistStock(coCode, fromTab, toTab) {
  const stock = (store.stocksByTab[fromTab] || []).find(
    (item) => stockCoCode(item) === coCode,
  );
  if (!stock || fromTab === toTab) return false;
  const added = await addToWatchlist(stock, toTab, false);
  await removeFromWatchlist(coCode, fromTab);
  return added;
}

// Drag and drop in the watchlist sidebar: puts a stock at `index` of `toTab`
// (index counted in that tab's list before the drop). Within one tab the new
// order shows at once and is undone if saving fails; across tabs the stock is
// saved in the new tab first, then removed from the old one.
export async function placeWatchlistStock(coCode, fromTab, toTab, index) {
  const source = store.stocksByTab[fromTab] || [];
  const from = source.findIndex((item) => stockCoCode(item) === coCode);
  if (from < 0) return;
  const stock = source[from];

  if (fromTab === toTab) {
    const next = source.filter((_, position) => position !== from);
    next.splice(index > from ? index - 1 : index, 0, stock);
    applyTabStocks(fromTab, next);
    const response = await saveWatchlistTab(fromTab, next);
    if (!response?.ok) {
      applyTabStocks(fromTab, source);
      throw new Error(response?.message || "Unable to save the new order.");
    }
    return;
  }

  const target = store.stocksByTab[toTab] || [];
  const before = target
    .slice(0, index)
    .filter((item) => stockCoCode(item) !== coCode);
  const after = target
    .slice(index)
    .filter((item) => stockCoCode(item) !== coCode);
  const next = [...before, stock, ...after];
  const response = await saveWatchlistTab(toTab, next);
  if (!response?.ok) {
    throw new Error(response?.message || "Unable to save your watchlist.");
  }
  applyTabStocks(toTab, next);
  await removeFromWatchlist(coCode, fromTab);
}

// Empties a tab one stock at a time with the same request as a single remove.
export async function clearWatchlistTab(tab) {
  const coCodes = (store.stocksByTab[tab] || [])
    .map(stockCoCode)
    .filter(Boolean);
  for (const coCode of coCodes) {
    await removeFromWatchlist(coCode, tab);
  }
}

// Loads the watchlist once the user is signed in and clears it on sign-out.
export function useWatchlistSession() {
  const isLoginDone = useSelector(selectIsLoginDone);
  const clientOnly = useSelector((state) => state.auth.user?.clientOnly);

  useEffect(() => {
    if (isLoginDone === true) loadWatchlist();
    if (isLoginDone === false) resetWatchlist();
  }, [isLoginDone, clientOnly]);

  return isLoginDone;
}

export function WatchlistButton({
  coCode,
  name = "stock",
  className = "",
  showLabel = false,
}) {
  const dispatch = useDispatch();
  const isLoginDone = useWatchlistSession();
  const user = useSelector((state) => selectAuth(state).user);
  const { tabs, stocksByTab, loaded } = useWatchlistStore();
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef(null);
  const menuRef = useRef(null);
  // Fixed-position coordinates for the menu; null until measured
  const [menuPos, setMenuPos] = useState(null);
  // Set when a signed-out user clicks; resume the watchlist action after sign-in.
  const pendingOpenRef = useRef(false);
  const code = String(coCode ?? "").trim();
  const saved = Boolean(code) && tabs.has(code);
  const tabList = Array.from(
    new Set([
      ...DEFAULT_TABS,
      ...Object.keys(stocksByTab)
        .map(Number)
        .filter((tab) => stocksByTab[tab]?.length),
    ]),
  ).sort((a, b) => a - b);

  function inTab(tab) {
    return (stocksByTab[tab] || []).some(
      (stock) => stockCoCode(stock) === code,
    );
  }

  useEffect(() => {
    if (isLoginDone === false) pendingOpenRef.current = false;
    if (isLoginDone !== true || !pendingOpenRef.current) return;
    pendingOpenRef.current = false;
    if (
      (user?.source === "google" || user?.socialProvider === "google") &&
      !user?.mobile
    ) {
      window.dispatchEvent(new Event("ep:open-login"));
      return;
    }
    setMenuOpen(true);
  }, [isLoginDone, user]);

  // The menu renders in <body> with fixed positioning so table scroll areas
  // cannot clip it. Place it under the button, flipped left or up when it
  // would run off the screen.
  useLayoutEffect(() => {
    if (!menuOpen) {
      setMenuPos(null);
      return;
    }
    const anchor = wrapRef.current;
    const menu = menuRef.current;
    if (!anchor || !menu) return;
    const margin = 8;
    const rect = anchor.getBoundingClientRect();
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    let left = rect.left;
    if (left + width > window.innerWidth - margin) left = rect.right - width;
    left = Math.max(margin, left);
    let top = rect.bottom + 4;
    if (
      top + height > window.innerHeight - margin &&
      rect.top - height - 4 > margin
    ) {
      top = rect.top - height - 4;
    }
    setMenuPos({ top, left });
  }, [menuOpen, loaded, tabList.length]);

  // Close the menu on an outside click, Escape, scroll or resize
  useEffect(() => {
    if (!menuOpen) return undefined;
    function onPointerDown(event) {
      if (
        !wrapRef.current?.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    function close() {
      setMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menuOpen]);

  async function toggle(tab, remove) {
    setMenuOpen(false);
    setBusy(true);
    try {
      if (remove) {
        await removeFromWatchlist(code, tab);
        dispatch(
          noticeRequested({
            message: `${name} removed from Watchlist ${tab}.`,
          }),
        );
      } else {
        const added = await addToWatchlist({ coCode: code }, tab, false);
        dispatch(
          noticeRequested({
            message: added
              ? `${name} added to Watchlist ${tab}.`
              : `${name} is already in Watchlist ${tab}.`,
          }),
        );
      }
    } catch (error) {
      dispatch(
        noticeRequested({
          variant: "danger",
          message: error.message || "Unable to update your watchlist.",
        }),
      );
    } finally {
      setBusy(false);
    }
  }

  function handleClick(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!code || busy) return;

    if (
      isLoginDone === true &&
      (user?.source === "google" || user?.socialProvider === "google") &&
      !user?.mobile
    ) {
      window.dispatchEvent(new Event("ep:open-login"));
      return;
    }

    if (isLoginDone !== true) {
      pendingOpenRef.current = true;
      window.dispatchEvent(new Event("ep:open-login"));
      return;
    }

    setMenuOpen((open) => !open);
  }

  const label = `Add ${name} to a watchlist`;
  const spinner = (
    <span
      className="spinner-border spinner-border-sm"
      style={{ height: 12, width: 12 }}
      aria-hidden="true"
    />
  );

  const button = showLabel ? (
    <button
      type="button"
      className={`btn btn-sm btn-outline-secondary text-body-emphasis d-inline-flex align-items-center gap-2 fw-bold text-nowrap ${className}`}
      onClick={handleClick}
      disabled={!code || busy}
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      aria-label={label}
      title={label}
    >
      {busy ? (
        spinner
      ) : (
        <i
          className={`${saved ? "fa-solid" : "fa-regular"} fa-bookmark`}
          aria-hidden="true"
        />
      )}
      <span>{saved ? "In Watchlist" : "Add to Watchlist"}</span>
    </button>
  ) : (
    <button
      type="button"
      className={`btn btn-sm border-0 bg-transparent shadow-none d-inline-flex align-items-center justify-content-center p-0 ${className}`}
      style={{ height: 32, width: 32 }}
      onClick={handleClick}
      disabled={!code || busy}
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      aria-label={label}
      title={label}
    >
      {busy ? (
        spinner
      ) : (
        <i
          className={`${saved ? "fa-solid" : "fa-regular"} fa-bookmark text-body-emphasis`}
          aria-hidden="true"
        />
      )}
    </button>
  );

  return (
    <span ref={wrapRef} className="position-relative d-inline-flex">
      {button}
      {menuOpen
        ? createPortal(
            <div
              ref={menuRef}
              className="dropdown-menu show shadow-sm p-1"
              style={{
                position: "fixed",
                top: menuPos?.top ?? 0,
                left: menuPos?.left ?? 0,
                // Hidden for the first frame, while its size is measured
                visibility: menuPos ? "visible" : "hidden",
                minWidth: 190,
                zIndex: 1080,
              }}
              role="menu"
              aria-label={`Add ${name} to watchlist`}
              // Rows may sit inside links; keep menu clicks from following them
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
              }}
            >
              <h6 className="dropdown-header px-2 py-1 small">
                Add to watchlist
              </h6>
              {!loaded ? (
                <span className="dropdown-item-text small text-secondary px-2">
                  Loading...
                </span>
              ) : (
                tabList.map((tab) => {
                  const checked = inTab(tab);
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={checked}
                      className="dropdown-item d-flex align-items-center justify-content-between gap-3 rounded-2 px-2 py-2 small"
                      onClick={() => toggle(tab, checked)}
                    >
                      <span>Watchlist {tab}</span>
                      <i
                        className={
                          checked
                            ? "fa-solid fa-square-check text-primary"
                            : "fa-regular fa-square text-secondary"
                        }
                        aria-hidden="true"
                      />
                    </button>
                  );
                })
              )}
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}
