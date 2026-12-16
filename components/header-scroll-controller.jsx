"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const TOP_LOCK_OFFSET = 80;
const MIN_SCROLL_DELTA = 1;
const HIDE_SCROLL_DISTANCE = 18;
const SHOW_SCROLL_DISTANCE = 10;

export function HeaderScrollController() {
  const pathname = usePathname();

  useEffect(() => {
    const header = document.querySelector(".site-header");
    const mobileToggle = document.getElementById("mobile-nav-toggle");

    if (!header) {
      return undefined;
    }

    let lastScrollY = window.scrollY;
    let ticking = false;
    let scrollIntent = 0;
    let scrollDirection = 0;

    function showHeader() {
      header.classList.remove("header-hidden");
    }

    function blurActiveHeaderElement() {
      const activeElement = document.activeElement;

      if (
        activeElement instanceof HTMLElement &&
        header.contains(activeElement)
      ) {
        activeElement.blur();
      }
    }

    function resetScrollIntent(currentScrollY) {
      lastScrollY = currentScrollY;
      scrollIntent = 0;
      scrollDirection = 0;
    }

    function isHeaderLockedOpen(scrollY) {
      return (
        scrollY <= TOP_LOCK_OFFSET ||
        mobileToggle?.checked ||
        header.matches(":focus-within") ||
        header.dataset.sectionScroll === "true"
      );
    }

    function updateHeader() {
      const currentScrollY = Math.max(window.scrollY, 0);
      const delta = currentScrollY - lastScrollY;

      if (isHeaderLockedOpen(currentScrollY)) {
        showHeader();
        resetScrollIntent(currentScrollY);
        ticking = false;
        return;
      }

      if (Math.abs(delta) >= MIN_SCROLL_DELTA) {
        const nextDirection = delta > 0 ? 1 : -1;

        if (nextDirection !== scrollDirection) {
          scrollDirection = nextDirection;
          scrollIntent = 0;
        }

        scrollIntent += Math.abs(delta);

        if (
          (nextDirection > 0 && scrollIntent >= HIDE_SCROLL_DISTANCE) ||
          (nextDirection < 0 && scrollIntent >= SHOW_SCROLL_DISTANCE)
        ) {
          header.classList.toggle("header-hidden", nextDirection > 0);
          scrollIntent = 0;
        }
      }

      lastScrollY = currentScrollY;
      ticking = false;
    }

    function requestUpdate() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateHeader);
      }
    }

    function handleMobileToggleChange() {
      if (mobileToggle?.checked) {
        showHeader();
        resetScrollIntent(Math.max(window.scrollY, 0));
      } else {
        requestUpdate();
      }
    }

    function syncRouteHeaderState() {
      const currentScrollY = Math.max(window.scrollY, 0);

      blurActiveHeaderElement();
      showHeader();
      resetScrollIntent(currentScrollY);
      requestUpdate();
    }

    syncRouteHeaderState();

    const routeFrame = window.requestAnimationFrame(syncRouteHeaderState);
    const routeTimer = window.setTimeout(syncRouteHeaderState, 120);

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    mobileToggle?.addEventListener("change", handleMobileToggleChange);

    return () => {
      window.cancelAnimationFrame(routeFrame);
      window.clearTimeout(routeTimer);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      mobileToggle?.removeEventListener("change", handleMobileToggleChange);
    };
  }, [pathname]);

  return null;
}
