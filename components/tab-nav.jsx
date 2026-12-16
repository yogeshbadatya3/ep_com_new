"use client";

import Link from "next/link";

export function TabNav({
  items,
  activeKey,
  onSelect,
  ariaLabel = "Navigation tabs",
  className = "",
  variant = "default",
  // Smaller text and padding (underline variant), e.g. the watchlist sidebar
  compact = false,
}) {
  const isTabsVariant = variant === "tabs";
  const isUnderlineVariant = variant === "underline";

  return (
    <nav
      className={
        isTabsVariant
          ? `nav nav-tabs border-bottom rounded-top d-inline-flex flex-nowrap mb-3 ${className}`
          : isUnderlineVariant
            ? `nav flex-nowrap gap-3 gap-md-4 overflow-x-auto mb-0 border-0 ${className}`
            : `nav flex-nowrap gap-3 overflow-x-auto overflow-y-hidden mb-0 border-0 ${className}`
      }
      aria-label={ariaLabel}
      role="tablist"
    >
      {items.map((item) => {
        const isActive = item.key === activeKey;

        const tabClassName = isTabsVariant
          ? `nav-link text-center text-nowrap fw-bold rounded-0 rounded-top-1 ${
              isActive
                ? "active text-body border-0 border-bottom border-primary border-2"
                : "text-body-secondary"
            }`
          : isUnderlineVariant
            ? `nav-link flex-shrink-0 text-center text-nowrap rounded-0 border-top-0 border-start-0 border-end-0 px-0 ${compact ? "py-1 small" : "py-2 fs-6"} bg-transparent ${
                isActive
                  ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
                  : "text-body-emphasis fw-normal"
              }`
            : `nav-link flex-shrink-0 text-center text-nowrap rounded-0 px-0 py-2 bg-transparent ${
                isActive
                  ? "active text-primary fw-bold border-0 border-bottom border-primary border-2"
                  : "text-body-secondary"
              }`;

        if (item.href) {
          return (
            <Link
              key={item.key}
              href={item.href}
              prefetch
              className={tabClassName}
              aria-current={isActive ? "page" : undefined}
              role="tab"
              aria-selected={isActive}
            >
              {item.label}
            </Link>
          );
        }

        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={tabClassName}
            onClick={() => onSelect?.(item.key)}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
