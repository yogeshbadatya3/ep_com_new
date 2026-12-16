"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Same colors as the search box's animated border
const BAR_COLOR =
  "linear-gradient(90deg, #00477a, #00a2ff 70%, #ffffff 85%, #00a2ff)";
const SAFETY_TIMEOUT_MS = 15000;

// Rendered inside .site-header (sticky), so it sits on the header's bottom edge
export function RouteProgressBar() {
  return (
    <Suspense fallback={null}>
      <RouteProgressBarInner />
    </Suspense>
  );
}

function RouteProgressBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() || "";
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const routeRef = useRef("");
  const tickRef = useRef(null);
  const hideRef = useRef(null);
  const safetyRef = useRef(null);
  const observerRef = useRef(null);

  function finish() {
    observerRef.current?.disconnect();
    observerRef.current = null;
    clearInterval(tickRef.current);
    clearTimeout(safetyRef.current);
    setProgress(100);
    clearTimeout(hideRef.current);
    hideRef.current = setTimeout(() => {
      setVisible(false);
      hideRef.current = setTimeout(() => setProgress(0), 300);
    }, 200);
  }

  useEffect(() => {
    function start() {
      clearTimeout(hideRef.current);
      clearInterval(tickRef.current);
      clearTimeout(safetyRef.current);
      setVisible(true);
      setProgress(10);
      // Creep towards 90% until the new route renders
      tickRef.current = setInterval(() => {
        setProgress((value) => (value < 90 ? value + (90 - value) * 0.1 : value));
      }, 200);
      safetyRef.current = setTimeout(finish, SAFETY_TIMEOUT_MS);
    }

    function handleClick(event) {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      ) {
        return;
      }

      const link = event.target.closest("a[href]");

      if (
        !link ||
        (link.target && link.target !== "_self") ||
        link.hasAttribute("download")
      ) {
        return;
      }

      let url;

      try {
        url = new URL(link.href, window.location.href);
      } catch {
        return;
      }

      // Skip external links and same-page / hash-only links
      if (
        url.origin !== window.location.origin ||
        (url.pathname === window.location.pathname &&
          url.search === window.location.search)
      ) {
        return;
      }

      start();
    }

    function handlePopState() {
      const nextRoute = `${window.location.pathname}${window.location.search}`;

      if (nextRoute !== routeRef.current) {
        start();
      }
    }

    // Capture phase: next/link calls preventDefault before a bubbling listener runs
    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", handlePopState);
      clearInterval(tickRef.current);
      clearTimeout(hideRef.current);
      clearTimeout(safetyRef.current);
      observerRef.current?.disconnect();
    };
  }, []);

  useEffect(() => {
    routeRef.current = `${pathname}${search ? `?${search}` : ""}`;

    // A route with loading.jsx changes the URL as soon as its skeleton shows,
    // so wait until the skeleton (marked data-route-loading) is replaced.
    if (!document.querySelector("[data-route-loading]")) {
      finish();
      return;
    }

    observerRef.current?.disconnect();
    observerRef.current = new MutationObserver(() => {
      if (!document.querySelector("[data-route-loading]")) finish();
    });
    observerRef.current.observe(document.body, { childList: true, subtree: true });
  }, [pathname, search]);

  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        left: 0,
        bottom: 0,
        zIndex: 1,
        height: "0.1rem",
        width: `${progress}%`,
        background: BAR_COLOR,
        opacity: visible ? 1 : 0,
        pointerEvents: "none",
        transition: "width 200ms ease, opacity 300ms ease",
      }}
    />
  );
}
