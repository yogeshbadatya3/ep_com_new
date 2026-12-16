"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// On phones the header search bar is hidden until this attribute is set
// (see .header-search-slot in globals.css).
const SEARCH_OPEN_ATTR = "data-mobile-search";

// The search button sits between the first two and last two items.
const NAV_ITEMS = [
  { href: "/news", icon: "fa-regular fa-newspaper", label: "News" },
  { href: "/prediction", icon: "fa-solid fa-chart-line", label: "Prediction" },
  {
    href: "/fii-dii-data",
    icon: "fa-solid fa-chart-column",
    label: "FII / DII",
  },
  { href: "/giftnifty", icon: "fa-solid fa-earth-asia", label: "Gift Nifty" },
];

// Same colors as the site header (.site-header .brand-search-bar in globals.css).
const HEADER_BG = "#0b1628";
const HEADER_BORDER = "#1c2a40";

// Bootstrap's smallest text size (.small, 14px) is too wide for five labels
// on a phone.
const LABEL_STYLE = { fontSize: 11, lineHeight: 1.2 };

export function MobileBottomNav() {
  const pathname = usePathname();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  // Hide and show together with the header, which HeaderScrollController
  // slides away on scroll down by adding "header-hidden".
  useEffect(() => {
    const header = document.querySelector(".site-header");
    if (!header) return undefined;

    const sync = () => setIsHidden(header.classList.contains("header-hidden"));
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(header, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      document.documentElement.setAttribute(SEARCH_OPEN_ATTR, "open");
    } else {
      document.documentElement.removeAttribute(SEARCH_OPEN_ATTR);
    }
  }, [isSearchOpen]);

  // Close the search bar after navigating to another page.
  useEffect(() => {
    setIsSearchOpen(false);
  }, [pathname]);

  // While open, a tap/click outside the search bar (or on its dimmed
  // backdrop) or scrolling the page closes it.
  useEffect(() => {
    if (!isSearchOpen) return;

    const isOutside = (target) => {
      const slot = document.querySelector(".header-search-slot");
      return (
        !slot?.contains(target) ||
        Boolean(target.closest?.(".header-search-backdrop"))
      );
    };
    const closeIfOutside = (event) => {
      if (isOutside(event.target)) setIsSearchOpen(false);
    };

    document.addEventListener("pointerdown", closeIfOutside);
    document.addEventListener("touchmove", closeIfOutside, { passive: true });
    document.addEventListener("wheel", closeIfOutside, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", closeIfOutside);
      document.removeEventListener("touchmove", closeIfOutside);
      document.removeEventListener("wheel", closeIfOutside);
    };
  }, [isSearchOpen]);

  // The menu drawer's search box opens this search too.
  useEffect(() => {
    const handleOpenSearch = () => openSearch();
    window.addEventListener("ep:open-search", handleOpenSearch);
    return () => window.removeEventListener("ep:open-search", handleOpenSearch);
  });

  function openSearch(event) {
    // Keep this tap from counting as an outside click.
    event?.stopPropagation();
    const wasOpen =
      document.documentElement.getAttribute(SEARCH_OPEN_ATTR) === "open";
    setIsSearchOpen(true);
    document.documentElement.setAttribute(SEARCH_OPEN_ATTR, "open");

    // Bring the (possibly scrolled-away) header back and focus the input so
    // the keyboard opens right away.
    document.querySelector(".site-header")?.classList.remove("header-hidden");
    document.getElementById("site-search")?.focus({ preventScroll: true });

    if (!wasOpen) animateSearchIn();
  }

  // The slot only switches from display: none to block, so without this the
  // search bar just pops in. Slide it down, then pulse a ring around the box.
  function animateSearchIn() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const slot = document.querySelector(".header-search-slot");
    slot?.animate(
      [
        { opacity: 0, transform: "translateY(-12px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    // An outline, because the box's box-shadow is set with !important, which
    // would win over the animation.
    const primaryRgb = getComputedStyle(document.documentElement)
      .getPropertyValue("--bs-primary-rgb")
      .trim();
    slot?.querySelector("form")?.animate(
      [
        { outline: `2px solid rgba(${primaryRgb}, 0.9)`, outlineOffset: "0px" },
        { outline: `2px solid rgba(${primaryRgb}, 0)`, outlineOffset: "8px" },
      ],
      { duration: 700, delay: 180, easing: "ease-out" },
    );
  }

  function renderItem({ href, icon, label }) {
    const isActive = pathname === href || pathname?.startsWith(`${href}/`);

    return (
      <Link
        key={href}
        href={href}
        prefetch={pathname === "/" ? false : undefined}
        className={`col d-flex flex-column align-items-center gap-1 py-2 text-decoration-none ${isActive ? "text-primary-emphasis" : "text-muted"}`}
        aria-current={isActive ? "page" : undefined}
      >
        <span
          className={`d-flex justify-content-center rounded-pill px-3 py-1 fs-6${isActive ? " bg-primary bg-opacity-25" : ""}`}
        >
          <i className={icon} aria-hidden="true" />
        </span>
        <span className="fw-semibold text-truncate mw-100" style={LABEL_STYLE}>
          {label}
        </span>
      </Link>
    );
  }

  return (
    <>
      {/* Keeps the end of the footer from hiding behind the floating nav. */}
      <div
        className="bg-black d-md-none py-5"
        aria-hidden="true"
      />
      <nav
        data-bs-theme="dark"
        className="fixed-bottom d-md-none mx-3 mb-2 px-1 border rounded-4 shadow"
        style={{
          background: HEADER_BG,
          "--bs-border-color": HEADER_BORDER,
          // Bootstrap has no transform utilities. The extra 3rem also moves
          // the raised search circle and the bottom gap off screen.
          transform: isHidden ? "translateY(calc(100% + 3rem))" : "none",
          // Same timing as the header in globals.css.
          transition: isHidden
            ? "transform 0.24s cubic-bezier(0.4, 0, 1, 1)"
            : "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        aria-hidden={isHidden || undefined}
        inert={isHidden || undefined}
        aria-label="Quick navigation"
      >
        <div className="row g-0 align-items-end">
          {NAV_ITEMS.slice(0, 2).map(renderItem)}
          <div
            className={`col d-flex flex-column align-items-center gap-1 py-2 ${isSearchOpen ? "text-primary-emphasis" : "text-muted"}`}
          >
            {/* Bootstrap has no fixed-size or negative-margin utilities, so
                the raised circle's size and lift stay inline. */}
            <button
              type="button"
              className={`btn btn-primary rounded-circle border-4 shadow d-flex align-items-center justify-content-center p-0 fs-5${isSearchOpen ? " active" : ""}`}
              style={{
                width: 54,
                height: 54,
                marginTop: -30,
                borderColor: HEADER_BG,
              }}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={openSearch}
              aria-label="Search stocks"
            >
              <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            </button>
            <span className="fw-semibold" style={LABEL_STYLE}>
              Search
            </span>
          </div>
          {NAV_ITEMS.slice(2).map(renderItem)}
        </div>
      </nav>
    </>
  );
}

// Same colors as the previous menu drawer. Setting --bs-border-color makes
// every Bootstrap border inside the drawer use the faint divider color.
// Bootstrap's default offcanvas width (400px) covers the whole screen on
// phones, so keep it to 80% and leave the page visible beside it.
const PANEL_STYLE = {
  "--bs-offcanvas-width": "min(80vw, 320px)",
  backgroundColor: "#07111f",
  "--bs-border-color": "rgba(255, 255, 255, 0.12)",
};
const SUBMENU_STYLE = { backgroundColor: "#0b1727", color: "#dbe4ef" };
const CLOSE_STYLE = {
  width: 34,
  height: 34,
  borderColor: "rgba(255, 255, 255, 0.24)",
};

// Phone menu: Bootstrap offcanvas opened by the header's hamburger button,
// one full-width row per link, grouped under small grey labels. Sections with
// sub-links expand in place.
// `items` is the same menu list the desktop header uses (see layout.jsx).
export function MobileNavDrawer({ items, screenerGroups, premium }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState("");

  // Group the links by section, keeping their order
  const sections = [];
  items.forEach(({ section, links, screener, ...item }) => {
    let group = sections.find(({ label }) => label === section);
    if (!group) {
      group = { label: section, items: [] };
      sections.push(group);
    }
    group.items.push({
      ...item,
      groups: screener
        ? screenerGroups.map(({ title, tabs }) => ({
            title,
            links: tabs.map(([slug, label]) => [`/screener/${slug}`, label]),
          }))
        : links && [{ links }],
    });
  });

  // Close after navigating
  useEffect(() => {
    setOpen(false);
    setExpanded("");
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;

    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function openSearch() {
    setOpen(false);
    window.dispatchEvent(new Event("ep:open-search"));
  }

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href);
  const rowClass =
    "list-group-item list-group-item-action bg-transparent text-white border-0 border-bottom fw-bold py-3";

  // Fade a row while it is pressed, like PressableLink on the home page
  const [pressed, setPressed] = useState("");
  const release = () => setPressed("");
  const pressProps = (key) => ({
    onPointerDown: () => setPressed(key),
    onPointerUp: release,
    onPointerLeave: release,
    onPointerCancel: release,
  });
  const fade = (key) => (pressed === key ? " opacity-75" : "");

  return (
    <>
      <button
        type="button"
        className="btn p-0 border-0 d-inline-flex d-lg-none align-items-center justify-content-center text-white order-0"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
      >
        <i className="fa-solid fa-bars fs-5" aria-hidden="true" />
        <span className="visually-hidden">Open navigation</span>
      </button>

      <div
        id="mobile-nav-drawer"
        className={`offcanvas offcanvas-start d-lg-none text-white${open ? " show" : ""}`}
        style={PANEL_STYLE}
        data-bs-theme="dark"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        inert={!open}
      >
        <div className="offcanvas-header gap-3 py-2 border-bottom">
          <button
            type="button"
            className="btn p-0 border rounded-1 d-inline-flex align-items-center justify-content-center flex-shrink-0 text-white"
            style={CLOSE_STYLE}
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
          <Link href="/" className="d-inline-flex">
            <img
              src="/images/EquityPandit.svg"
              alt="EquityPandit"
              width={121}
              height={20}
              className="d-block"
            />
          </Link>
        </div>

        <div className="offcanvas-body p-0">
          <div className="p-3">
            <button
              type="button"
              className="btn border w-100 d-flex align-items-center gap-2 text-start text-white-50"
              style={SUBMENU_STYLE}
              onClick={openSearch}
            >
              <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
              Search a company
            </button>
          </div>

          <nav aria-label="Primary navigation">
            {sections.map(({ label, items }) => (
              <Fragment key={label}>
                <p className="small text-white-50 px-3 pt-3 pb-1 mb-0">
                  {label}
                </p>
                <div className="list-group list-group-flush rounded-0 border-top">
                  {items.map(({ href, label: itemLabel, groups }) => {
                    const isOpen = expanded === itemLabel;

                    return (
                      <Fragment key={href}>
                        <div className="d-flex">
                          <Link
                            href={href}
                            prefetch={pathname === "/" ? false : undefined}
                            className={`${rowClass} flex-grow-1${fade(href)}`}
                            {...pressProps(href)}
                            aria-current={isActive(href) ? "page" : undefined}
                          >
                            {itemLabel}
                          </Link>
                          {groups ? (
                            <button
                              type="button"
                              className={`${rowClass} w-auto px-3${fade(`${href}:toggle`)}`}
                              {...pressProps(`${href}:toggle`)}
                              onClick={() =>
                                setExpanded(isOpen ? "" : itemLabel)
                              }
                              aria-expanded={isOpen}
                              aria-label={`Toggle ${itemLabel} submenu`}
                            >
                              <i
                                className={`fa-solid ${isOpen ? "fa-chevron-down" : "fa-chevron-right"} small`}
                                aria-hidden="true"
                              />
                            </button>
                          ) : null}
                        </div>
                        {isOpen
                          ? groups.map(({ title, links }) => (
                              <Fragment key={title || itemLabel}>
                                {title ? (
                                  <p
                                    className="small text-white-50 ps-4 pe-3 pt-3 pb-1 mb-0"
                                    style={SUBMENU_STYLE}
                                  >
                                    {title}
                                  </p>
                                ) : null}
                                {links.map(([linkHref, linkLabel]) => (
                                  <Link
                                    key={linkHref}
                                    href={linkHref}
                                    prefetch={false}
                                    className={`list-group-item list-group-item-action border-0 border-bottom ps-4${fade(linkHref)}`}
                                    {...pressProps(linkHref)}
                                    style={SUBMENU_STYLE}
                                    aria-current={
                                      pathname === linkHref ? "page" : undefined
                                    }
                                  >
                                    {linkLabel}
                                  </Link>
                                ))}
                              </Fragment>
                            ))
                          : null}
                      </Fragment>
                    );
                  })}
                </div>
              </Fragment>
            ))}

            <div className="list-group list-group-flush rounded-0 border-top mt-3">
              <a
                href={premium.href}
                target="_blank"
                rel="noopener"
                className={`${rowClass} text-warning d-flex align-items-center gap-2${fade("premium")}`}
                {...pressProps("premium")}
              >
                <i className="fa-solid fa-gem" aria-hidden="true" />
                {premium.label}
              </a>
            </div>
          </nav>
        </div>
      </div>

      {open ? (
        <div
          className="offcanvas-backdrop fade show d-lg-none"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      ) : null}
    </>
  );
}
