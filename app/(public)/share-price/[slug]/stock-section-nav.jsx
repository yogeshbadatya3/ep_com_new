"use client";

import { useEffect, useRef, useState } from "react";
import { SECTION_REQUEST_EVENT } from "./stock-section-loader.mjs";

const NAV_ITEMS = [
  ["Chart", "#chart"],
  ["Rating", "#stock-analysis", "New"],
  ["Technicals", "#technicals"],
  ["Historical Data", "#historical-data"],
  ["Quarterly Results", "#quarterly-results"],
  ["Profit & Loss", "#profit-loss"],
  ["Balance Sheet", "#balance-sheet"],
  ["Cash Flow", "#cash-flow"],
  ["Share Holdings", "#share-holdings"],
  ["MF Holdings", "#mf-holdings"],
  ["Corporate Actions", "#corporate-actions"],
  ["Company Details", "#company-details"],
  ["FAQs", "#faqs"],
];

const SCROLL_PADDING = 8;
const SMOOTH_SCROLL_LOCK_FALLBACK_MS = 700;

function countPendingSections(target) {
  if (!target) return Infinity;
  const cards = document.querySelectorAll('[data-section-placeholder="true"]');
  let count = 0;
  for (const card of cards) {
    if (card.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_PRECEDING) {
      break;
    }
    count++;
  }
  return count;
}

function isMobileViewport() {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }

  return window.matchMedia("(max-width: 767.98px)").matches;
}

export default function StockSectionNav({
  symbol,
  slug,
  initialSection = "#chart",
  currentPage = "share-price",
}) {
  const navRef = useRef(null);
  const pendingScrollRef = useRef(null);
  const programmaticScrollRef = useRef(false);
  const programmaticScrollTimerRef = useRef(null);

  const [activeHref, setActiveHref] = useState(initialSection);
  const [stickyOffset, setStickyOffset] = useState(0);
  const [navHeight, setNavHeight] = useState(0);

  const getNavHref = (href) => {
    if (currentPage !== "historical-data") {
      return href;
    }

    if (href === "#historical-data") {
      return href;
    }

    return `/share-price/${slug}${href}`;
  };

  const getSectionItems = () =>
    NAV_ITEMS.map(([, href]) => ({
      href,
      element: document.querySelector(href),
    })).filter((item) => item.element);

  const getHeaderMetrics = () => {
    const header = document.querySelector(".site-header");

    if (!header) {
      return {
        height: 0,
        visibleBottom: 0,
      };
    }

    const rect = header.getBoundingClientRect();
    const isHidden = header.classList.contains("header-hidden");

    return {
      height: Math.max(0, Math.round(rect.height)),
      visibleBottom: isHidden ? 0 : Math.max(0, Math.round(rect.bottom)),
    };
  };

  const getCurrentNavHeight = () =>
    Math.round(
      navRef.current?.getBoundingClientRect().height || navHeight || 0,
    );

  // Keep the same threshold for clicks and active tabs while the header slides.
  const getSectionOffset = () =>
    getHeaderMetrics().height + getCurrentNavHeight() + SCROLL_PADDING;

  const centerActiveTab = (href, behavior = "smooth") => {
    if (!isMobileViewport()) {
      return;
    }

    const tabScroller = navRef.current?.querySelector(
      ".stock-section-tabs-scroller",
    );
    const activeLink = tabScroller?.querySelector(`a[data-section="${href}"]`);

    if (!tabScroller || !activeLink) {
      return;
    }

    const tabListRect = tabScroller.getBoundingClientRect();
    const activeRect = activeLink.getBoundingClientRect();
    const left =
      activeLink.offsetLeft -
      tabScroller.clientWidth / 2 +
      activeRect.width / 2;

    if (
      activeRect.left >= tabListRect.left &&
      activeRect.right <= tabListRect.right
    ) {
      return;
    }

    tabScroller.scrollTo({
      behavior,
      left: Math.max(0, left),
    });
  };

  const scrollToSection = (href, behavior = "smooth") => {
    const targetHref = getNavHref(href);
    if (targetHref !== href) {
      return false;
    }

    const section = href.slice(1);
    const target = document.getElementById(section);
    if (behavior !== "instant") {
      window.dispatchEvent(
        new CustomEvent(SECTION_REQUEST_EVENT, { detail: section }),
      );
    }
    setActiveHref(href);
    centerActiveTab(href);
    // Scroll immediately and track the heading as earlier tables expand.
    const count = countPendingSections(target);
    pendingScrollRef.current = count ? { href, count } : null;
    if (!target) {
      return true;
    }

    window.history.replaceState(null, "", href);
    programmaticScrollRef.current = true;

    const header = document.querySelector(".site-header");
    header?.setAttribute("data-section-scroll", "true");
    header?.classList.remove("header-hidden");
    setStickyOffset(
      header
        ? Math.max(0, Math.round(header.getBoundingClientRect().bottom))
        : 0,
    );

    if (programmaticScrollTimerRef.current) {
      window.clearTimeout(programmaticScrollTimerRef.current);
    }

    const top =
      target.getBoundingClientRect().top + window.scrollY - getSectionOffset();

    window.scrollTo({
      behavior,
      top: Math.max(0, top),
    });

    const releaseHeaderLock = () => {
      programmaticScrollRef.current = false;
      header?.removeAttribute("data-section-scroll");
    };

    programmaticScrollTimerRef.current = window.setTimeout(
      releaseHeaderLock,
      SMOOTH_SCROLL_LOCK_FALLBACK_MS,
    );

    return true;
  };

  const handleNavClick = (event, href) => {
    const handled = scrollToSection(href);

    if (handled) {
      event.preventDefault();
    }
  };

  useEffect(() => {
    const syncActiveHash = () => {
      const hash = window.location.hash;

      setActiveHref(hash || initialSection);

      if (hash && hash !== initialSection) {
        scrollToSection(hash, "auto");
      }
    };

    syncActiveHash();

    window.addEventListener("hashchange", syncActiveHash);

    return () => {
      window.removeEventListener("hashchange", syncActiveHash);
    };
  }, [initialSection]);

  useEffect(() => {
    let sectionItems = [];
    let frameId = 0;

    const syncActiveSection = () => {
      frameId = 0;

      const pending = pendingScrollRef.current;
      if (pending) {
        const target = document.getElementById(pending.href.slice(1));
        if (target) {
          if (countPendingSections(target) !== pending.count) {
            scrollToSection(pending.href, "instant");
          }
          return;
        }
      }

      if (programmaticScrollRef.current) {
        return;
      }

      sectionItems = getSectionItems();

      if (!sectionItems.length) {
        return;
      }

      const offset = getSectionOffset();

      const activeItem =
        sectionItems
          .map((item) => ({
            ...item,
            top: item.element.getBoundingClientRect().top - offset,
          }))
          .filter((item) => item.top <= 1)
          .sort((a, b) => b.top - a.top)[0] || sectionItems[0];

      setActiveHref(activeItem.href);
      centerActiveTab(activeItem.href);
    };

    const requestSync = () => {
      if (!frameId) {
        frameId = window.requestAnimationFrame(syncActiveSection);
      }
    };

    const cancelPendingScroll = () => {
      pendingScrollRef.current = null;
    };

    requestSync();

    window.addEventListener("wheel", cancelPendingScroll, { passive: true });
    window.addEventListener("touchmove", cancelPendingScroll, { passive: true });
    window.addEventListener("scroll", requestSync, {
      passive: true,
    });

    window.addEventListener("resize", requestSync);

    const mutationObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(requestSync)
        : null;

    if (document.body) {
      mutationObserver?.observe(document.body, {
        childList: true,
        subtree: true,
      });
    }

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }

      mutationObserver?.disconnect();
      window.removeEventListener("wheel", cancelPendingScroll);
      window.removeEventListener("touchmove", cancelPendingScroll);
      window.removeEventListener("scroll", requestSync);
      window.removeEventListener("resize", requestSync);
    };
  }, [navHeight, stickyOffset]);

  useEffect(() => {
    const header = document.querySelector(".site-header");

    if (!header) {
      return undefined;
    }

    let frameId = 0;
    const timeoutIds = new Set();

    const updateStickyOffset = () => {
      frameId = 0;

      setStickyOffset(getHeaderMetrics().visibleBottom);
    };

    const requestUpdate = () => {
      if (!frameId) {
        frameId = window.requestAnimationFrame(updateStickyOffset);
      }
    };

    const requestSettledUpdate = () => {
      requestUpdate();

      [260, 360].forEach((delay) => {
        const timeoutId = window.setTimeout(() => {
          timeoutIds.delete(timeoutId);
          requestUpdate();
        }, delay);

        timeoutIds.add(timeoutId);
      });
    };

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(requestUpdate)
        : null;

    const mutationObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(requestSettledUpdate)
        : null;

    updateStickyOffset();
    resizeObserver?.observe(header);
    mutationObserver?.observe(header, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    header.addEventListener("transitionend", requestUpdate);
    window.addEventListener("scroll", requestSettledUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }

      timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId));
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      header.removeEventListener("transitionend", requestUpdate);
      window.removeEventListener("scroll", requestSettledUpdate);
      window.removeEventListener("resize", requestUpdate);
    };
  }, []);

  useEffect(() => {
    const nav = navRef.current;

    if (!nav) {
      return undefined;
    }

    const updateNavHeight = () => {
      setNavHeight(Math.round(nav.getBoundingClientRect().height));
    };

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateNavHeight)
        : null;

    updateNavHeight();
    resizeObserver?.observe(nav);
    window.addEventListener("resize", updateNavHeight);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updateNavHeight);
    };
  }, []);

  useEffect(() => {
    centerActiveTab(activeHref);
  }, [activeHref]);

  useEffect(() => {
    return () => {
      if (programmaticScrollTimerRef.current) {
        window.clearTimeout(programmaticScrollTimerRef.current);
        document
          .querySelector(".site-header")
          ?.removeAttribute("data-section-scroll");
      }
    };
  }, []);

  return (
    <>
      <div
        ref={navRef}
        className="border-bottom shadow-sm stock-section-nav-wrap position-sticky mt-2"
        style={{
          top: stickyOffset,
          zIndex: 1190,
          pointerEvents: "auto",
        }}
      >
        <div className="container-fluid px-2 px-xl-4 d-flex align-items-center overflow-hidden stock-section-nav-inner">
          <div
            className="stock-section-tabs-scroller d-md-none flex-grow-1 w-100 overflow-x-auto overflow-y-hidden border-bottom rounded-top hide-scrollbar"
            style={{
              minWidth: 0,
              WebkitOverflowScrolling: "touch",
              touchAction: "pan-x pan-y",
            }}
          >
            <nav
              className="nav stock-section-tabs d-inline-flex align-items-stretch flex-nowrap gap-1 mb-0 px-2"
              role="tablist"
              aria-label="Stock page sections"
              style={{ width: "max-content" }}
            >
              {NAV_ITEMS.map(([label, href, badge]) => {
                const isActive = activeHref === href;

                const navHref = getNavHref(href);

                return (
                  <a
                    aria-current={isActive ? "page" : undefined}
                    data-section={href}
                    className={`nav-link stock-section-tab position-relative d-inline-flex align-items-center justify-content-center align-self-stretch flex-shrink-0 text-center text-nowrap px-2 py-1 fw-semibold ${
                      isActive
                        ? "active text-primary"
                        : "text-body"
                    }`}
                    href={navHref}
                    key={href}
                    draggable={false}
                    onClick={(event) => handleNavClick(event, href)}
                  >
                    {badge ? (
                      <span
                        className="position-absolute start-50 translate-middle-x badge rounded-pill bg-warning text-dark px-1 py-0"
                        style={{
                          top: "0",
                          fontSize: "8px",
                          lineHeight: "1",
                        }}
                      >
                        {badge}
                      </span>
                    ) : null}

                    {label}
                  </a>
                );
              })}
              <a
                className="nav-link stock-section-tab position-relative d-inline-flex align-items-center justify-content-center align-self-stretch flex-shrink-0 text-center text-nowrap px-2 py-1 fw-semibold text-body"
                href="/ask-the-analyst"
              >
                Ask the Analyst
              </a>
            </nav>
          </div>

          <nav
            className="stock-section-tabs nav d-none d-md-flex flex-nowrap justify-content-md-start gap-1 fw-semibold flex-grow-1 w-100 px-md-2 overflow-x-auto overflow-y-hidden"
            role="tablist"
            aria-label="Stock page sections"
            style={{
              WebkitOverflowScrolling: "touch",
              minWidth: 0,
              pointerEvents: "auto",
              behavior: "smooth",
            }}
          >
            {NAV_ITEMS.map(([label, href, badge]) => {
              const isActive = activeHref === href;

              const navHref = getNavHref(href);

              return (
                <a
                  aria-current={isActive ? "page" : undefined}
                  data-section={href}
                  className={`nav-link stock-section-tab position-relative text-nowrap text-center flex-shrink-0 px-2 py-1 ${
                    isActive
                      ? "active fw-bold text-primary"
                      : "text-secondary"
                  }`}
                  href={navHref}
                  key={href}
                  draggable={false}
                  onClick={(event) => handleNavClick(event, href)}
                >
                  {badge ? (
                    <span
                      className="position-absolute start-50 translate-middle-x badge rounded-pill bg-warning text-dark px-1 py-0"
                      style={{
                        top: "0",
                        fontSize: "8px",
                        lineHeight: "1",
                      }}
                    >
                      {badge}
                    </span>
                  ) : null}

                  {label}
                </a>
              );
            })}
            <a
              className="nav-link stock-section-tab position-relative text-nowrap text-center flex-shrink-0 px-2 py-1 text-secondary"
              href="/ask-the-analyst"
            >
              Ask the Analyst
            </a>
          </nav>

        </div>
      </div>
    </>
  );
}
