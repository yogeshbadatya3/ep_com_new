"use client";

import Link from "next/link";
import { useWatchlistSession, useWatchlistStore } from "./watchlist-button";

const ITEMS = [
  {
    key: "profile",
    href: "/user/profile",
    icon: "fa-regular fa-user",
    short: "Profile",
    long: "My Profile",
  },
  // Watchlist page turned off for now
  // {
  //   key: "watchlist",
  //   href: "/user/watchlist",
  //   icon: "fa-regular fa-bookmark",
  //   short: "Watchlist",
  //   long: "My Watchlist",
  // },
];

// Account menu shared by the profile and watchlist pages: a column on
// desktop, a tab bar on phones.
export default function AccountMenu({ active, variant = "default", user }) {
  useWatchlistSession();
  const { tabs: watchlistCodes } = useWatchlistStore();
  const isReferenceVariant = variant === "reference";

  // Opens the header's Sign Out confirmation, so both use the same flow.
  const handleLogout = () => window.dispatchEvent(new Event("ep:open-logout"));

  if (isReferenceVariant) {
    const name = user?.name || user?.displayName || "EquityPandit Member";
    const initials =
      String(name)
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase() || "U";
    const referenceItems = [
      {
        label: "My Profile",
        href: "/user/profile",
        icon: "fa-solid fa-user",
        key: "profile",
      },
      // {
      //   label: "My Watchlist",
      //   href: "/market-today",
      //   icon: "fa-regular fa-heart",
      //   key: "watchlist",
      // },
    ];

    return (
      <aside className="border rounded-3 p-3" aria-label="Account menu">
        <div className="text-center pb-3 mb-3 border-bottom">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-circle bg-success-subtle text-success fw-bold fs-5 flex-shrink-0"
            style={{ width: 56, height: 56 }}
            aria-hidden="true"
          >
            {initials}
          </span>
          <div className="fw-bold text-body-emphasis mt-2 text-truncate">
            {name}
          </div>
          <div className="small text-body-secondary">EquityPandit Member</div>
        </div>
        <nav className="d-flex flex-column gap-1">
          {referenceItems.map((item) => {
            const isActive = item.key === active;
            const classes = `btn border-0 d-flex align-items-center gap-2 px-3 py-2 rounded-3 text-start ${isActive ? "bg-success-subtle text-success fw-semibold" : "bg-transparent text-body"}`;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={classes}
                aria-current={isActive ? "page" : undefined}
              >
                <i className={`${item.icon} fa-fw`} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            className="btn border-0 d-flex align-items-center gap-2 px-3 py-2 rounded-3 text-start bg-transparent text-body"
            onClick={handleLogout}
          >
            <i
              className="fa-solid fa-arrow-right-from-bracket fa-fw"
              aria-hidden="true"
            />
            Logout
          </button>
        </nav>
      </aside>
    );
  }

  const linkClass = (isActive) =>
    isActive
      ? "bg-primary-subtle text-primary"
      : "btn-light bg-transparent text-body";

  return (
    <aside
      className={isReferenceVariant ? "" : "col-12 col-lg-3"}
      aria-label="Account menu"
    >
      {/* Phones: equal tabs with the icon above the label */}
      <nav
        className={`border rounded-4 shadow-sm p-1 d-flex flex-row gap-1 d-lg-none ${isReferenceVariant ? "d-none" : ""}`}
      >
        {ITEMS.map((item) => {
          const isActive = item.key === active;
          const count = item.key === "watchlist" ? watchlistCodes.size : 0;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`btn btn-sm border-0 flex-fill w-100 d-flex flex-column align-items-center justify-content-center gap-1 py-2 px-1 lh-sm rounded-3 fw-semibold ${linkClass(isActive)}`}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="position-relative">
                <i
                  className={`${item.icon} fs-6 ${isActive ? "" : "text-body-tertiary"}`}
                  aria-hidden="true"
                />
                {count ? (
                  <span
                    className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-primary border border-2"
                    style={{ fontSize: 10, borderColor: "var(--bs-body-bg)" }}
                  >
                    {count}
                  </span>
                ) : null}
              </span>
              <span style={{ fontSize: 12 }}>{item.short}</span>
            </Link>
          );
        })}
        <button
          type="button"
          className="btn btn-sm btn-outline-danger border-0 flex-fill w-100 d-flex flex-column align-items-center justify-content-center gap-1 py-2 px-1 lh-sm rounded-3 fw-semibold"
          onClick={handleLogout}
        >
          <i
            className="fa-solid fa-arrow-right-from-bracket fs-6"
            aria-hidden="true"
          />
          <span style={{ fontSize: 12 }}>Sign Out</span>
        </button>
      </nav>

      <nav
        className={`border rounded-4 shadow-sm p-2 ${isReferenceVariant ? "d-flex" : "d-none d-lg-flex sticky-lg-top"} flex-column gap-1`}
        style={isReferenceVariant ? undefined : { top: 20 }}
      >
        {ITEMS.map((item) => {
          const isActive = item.key === active;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`btn border-0 d-flex align-items-center gap-2 px-3 py-2 rounded-3 fw-semibold text-nowrap ${linkClass(isActive)}`}
              aria-current={isActive ? "page" : undefined}
            >
              <i
                className={`${item.icon} fa-fw ${isActive ? "" : "text-body-tertiary"}`}
                aria-hidden="true"
              />
              {item.long}
              {item.key === "watchlist" ? (
                <span
                  className={`badge rounded-pill ms-auto ${
                    isActive
                      ? "bg-primary"
                      : "bg-body-secondary text-body-secondary"
                  }`}
                >
                  {watchlistCodes.size}
                </span>
              ) : null}
            </Link>
          );
        })}
        <hr className="my-1 mx-1" />
        <button
          type="button"
          className="btn btn-outline-danger border-0 d-flex align-items-center gap-2 px-3 py-2 rounded-3 fw-semibold text-nowrap"
          onClick={handleLogout}
        >
          <i
            className="fa-solid fa-arrow-right-from-bracket fa-fw"
            aria-hidden="true"
          />
          Sign Out
        </button>
      </nav>
    </aside>
  );
}
