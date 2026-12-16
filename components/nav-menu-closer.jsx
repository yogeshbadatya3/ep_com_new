"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function NavMenuCloser() {
  const pathname = usePathname();
  const pendingPathRef = useRef(null);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }

    const mobileQuery = window.matchMedia("(max-width: 991px)");

    function isElement(target) {
      return target instanceof Element;
    }

    function closeOpenMenus(exceptItem) {
      document
        .querySelectorAll(".topbar .nav-item.mobile-menu-open")
        .forEach((item) => {
          if (item !== exceptItem) {
            item.classList.remove("mobile-menu-open");
            item
              .querySelector("[data-nav-menu-toggle]")
              ?.setAttribute("aria-expanded", "false");
          }
        });
    }

    function resetDismissedMenus() {
      document
        .querySelectorAll(".topbar .nav-item.menu-dismissed")
        .forEach((item) => {
          item.classList.remove("menu-dismissed");
        });
    }

    function handleClick(event) {
      if (!isElement(event.target)) {
        return;
      }

      const trigger = event.target.closest(".topbar [data-nav-menu-toggle]");

      if (trigger && mobileQuery.matches) {
        event.preventDefault();
        event.stopPropagation();
        const navItem = trigger.closest(".nav-item");

        closeOpenMenus(navItem);
        navItem?.classList.toggle("mobile-menu-open");
        trigger.setAttribute(
          "aria-expanded",
          navItem?.classList.contains("mobile-menu-open") ? "true" : "false",
        );
        return;
      }

      const link = event.target.closest(".topbar .nav-menu a");

      if (!link) {
        const topbarLink = event.target.closest(".topbar a");

        if (topbarLink && mobileQuery.matches) {
          closeOpenMenus();
          closeMobileMenu();
        }

        if (topbarLink && topbarLink.target !== "_blank") {
          pendingPathRef.current = normalizePath(topbarLink.getAttribute("href"));
          updateActiveNavigation(pendingPathRef.current);
        }

        if (typeof topbarLink?.blur === "function") {
          topbarLink.blur();
        }

        return;
      }

      const navItem = link.closest(".nav-item");
      pendingPathRef.current = normalizePath(link.getAttribute("href"));
      updateActiveNavigation(pendingPathRef.current);
      navItem?.classList.add("menu-dismissed");
      closeOpenMenus();
      closeMobileMenu();
      link.blur();
    }

    function closeMobileMenu() {
      const mobileToggle = document.getElementById("mobile-nav-toggle");

      if (mobileToggle) {
        mobileToggle.checked = false;
      }
    }

    function handleMobileToggleChange() {
      const mobileToggle = document.getElementById("mobile-nav-toggle");

      if (!mobileToggle?.checked) {
        closeOpenMenus();
        resetDismissedMenus();
      }
    }

    function handlePointerLeave(event) {
      event.target.classList.remove("menu-dismissed");
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeOpenMenus();
        resetDismissedMenus();
        closeMobileMenu();
      }
    }

    function handleMediaChange() {
      if (!mobileQuery.matches) {
        closeOpenMenus();
        closeMobileMenu();
      }
    }

    const navItems = document.querySelectorAll(".topbar .nav-item");
    const mobileToggle = document.getElementById("mobile-nav-toggle");

    document.addEventListener("click", handleClick, true);
    document.addEventListener("keydown", handleKeyDown);
    addMediaListener(mobileQuery, handleMediaChange);
    mobileToggle?.addEventListener("change", handleMobileToggleChange);

    navItems.forEach((item) => {
      item.addEventListener("pointerleave", handlePointerLeave);
    });

    return () => {
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("keydown", handleKeyDown);
      removeMediaListener(mobileQuery, handleMediaChange);
      mobileToggle?.removeEventListener("change", handleMobileToggleChange);

      navItems.forEach((item) => {
        item.removeEventListener("pointerleave", handlePointerLeave);
      });
    };
  }, []);

  useEffect(() => {
    pendingPathRef.current = null;
    updateActiveNavigation(pathname);
  }, [pathname]);

  return null;
}

function normalizePath(path) {
  if (!path || path === "#") {
    return "/";
  }

  try {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://www.equitypandit.com";
    const parsed = new URL(path, origin);
    return parsed.pathname.replace(/\/+$/g, "") || "/";
  } catch {
    return String(path).replace(/\/+$/g, "") || "/";
  }
}

function updateActiveNavigation(path) {
  if (typeof document === "undefined") {
    return;
  }

  const currentPath = normalizePath(path);
  const primaryLinks = Array.from(
    document.querySelectorAll(".topbar .nav > .nav-item > a[href]"),
  );
  const menuLinks = Array.from(
    document.querySelectorAll(".topbar .nav-menu a[href]"),
  );
  const allLinks = [...primaryLinks, ...menuLinks];

  allLinks.forEach((link) => {
    link.classList.remove("nav-active", "nav-subnav-active");
    link.removeAttribute("aria-current");
  });

  const activePrimary = primaryLinks
    .map((link) => ({ link, href: normalizePath(link.getAttribute("href")) }))
    .filter(({ href }) => isActivePath(currentPath, href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.link;

  activePrimary?.classList.add("nav-active");

  menuLinks.forEach((link) => {
    const href = normalizePath(link.getAttribute("href"));

    if (href === currentPath) {
      link.classList.add("nav-subnav-active");
      link.setAttribute("aria-current", "page");
    }
  });

  if (
    activePrimary &&
    normalizePath(activePrimary.getAttribute("href")) === currentPath
  ) {
    activePrimary.setAttribute("aria-current", "page");
  }
}

function isActivePath(currentPath, href) {
  if (href === "/") {
    return currentPath === "/";
  }

  return currentPath === href || currentPath.startsWith(`${href}/`);
}

function addMediaListener(mediaQuery, handler) {
  if (typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", handler);
    return;
  }

  mediaQuery.addListener?.(handler);
}

function removeMediaListener(mediaQuery, handler) {
  if (typeof mediaQuery.removeEventListener === "function") {
    mediaQuery.removeEventListener("change", handler);
    return;
  }

  mediaQuery.removeListener?.(handler);
}
