"use client";

import { useSelector } from "react-redux";
import { cloneElement, isValidElement, useEffect, useState } from "react";
import { selectAuth } from "../../lib/store/auth-slice";

const LOCKED_BLUR_STYLE = { filter: "blur(5px)", opacity: 0.8 };

// Dummy value for a locked preview so real data never reaches the DOM
export function LockedValue({ children = "000.00" }) {
  return <span style={LOCKED_BLUR_STYLE}>{children}</span>;
}

// Table columns for a locked preview: the company column is a blurred dummy,
// the other columns show as usual
export function lockedTableColumns(columns) {
  return columns.map((column, index) => {
    if (index === 0) {
      return {
        ...column,
        // Divider after the company column, shown only while locked
        headerClassName: `${column.headerClassName || "p-3"} border-end`,
        cellClassName: `${column.cellClassName || "p-3 fw-normal"} border-end`,
        cellClassNameKey: undefined,
        render: () => (
          <span className="d-flex flex-column">
            <LockedValue>
              <span className="fw-bold">SYMBOL</span>
            </LockedValue>
            <LockedValue>
              <small className="text-muted">Company Name</small>
            </LockedValue>
          </span>
        ),
      };
    }

    if (column.key === "dayRange" || column.key === "weekRange") {
      return {
        ...column,
        render: (...args) => {
          const content = column.render
            ? column.render(...args)
            : (args[0]?.[column.key] ?? "-");
          return isValidElement(content) ? (
            cloneElement(content, { blurValues: true })
          ) : (
            <LockedValue>{content}</LockedValue>
          );
        },
      };
    }

    if (column.key !== "watchlist") {
      return {
        ...column,
        render: (...args) => (
          <LockedValue>
            {column.render
              ? column.render(...args)
              : (args[0]?.[column.key] ?? "-")}
          </LockedValue>
        ),
      };
    }

    return column;
  });
}

export function LoginRequiredSection({
  centerLock = false,
  children,
  className = "",
  initiallyLoggedIn = false,
  label = "Login required",
  message = "",
  preview = null,
}) {
  const { isLoginDone } = useSelector(selectAuth);
  // Redux auth can be hydrated from browser storage before React hydrates this
  // component. Keep the server-provided decision for the first client render,
  // then let the client auth state take over after hydration.
  const [hasHydrated, setHasHydrated] = useState(false);
  useEffect(() => setHasHydrated(true), []);
  const isLoggedIn =
    hasHydrated && isLoginDone !== null ? isLoginDone : initiallyLoggedIn;

  if (isLoggedIn) return children;

  // Preview with a single lock in the middle, or a sign-in box when there is
  // a message; a click anywhere opens the login
  if (preview && centerLock) {
    return (
      <section
        data-open-login
        className={`position-relative overflow-hidden ${className}`}
        style={{ cursor: "pointer" }}
        aria-label={label}
      >
        <div
          aria-hidden="true"
          inert
          style={{ pointerEvents: "none", userSelect: "none" }}
        >
          {preview}
        </div>
        <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-start justify-content-center px-3 pb-3 mt-5 pt-5">
          {message ? (
            <button
              type="button"
              data-open-login
              className="bg-body border rounded-3 shadow d-flex flex-column align-items-center justify-content-center gap-2 text-center px-4 py-3"
              style={{
                width: "min(286px, 100%)",
                minHeight: 160,
              }}
              aria-label={label}
            >
              <span
                className="bg-dark text-white rounded-circle d-inline-flex align-items-center justify-content-center"
                style={{ height: 40, width: 40, fontSize: 15 }}
                aria-hidden="true"
              >
                <i className="fa-solid fa-lock" />
              </span>
              <span className="small text-body-emphasis fw-semibold lh-base">
                {message}
              </span>
              <span className="btn btn-primary btn-sm px-4 mt-1">Sign in</span>
            </button>
          ) : (
            <button
              type="button"
              data-open-login
              className="btn btn-dark rounded-circle shadow d-inline-flex align-items-center justify-content-center p-0"
              style={{ height: 40, width: 40 }}
              aria-label={label}
              title={label}
            >
              <i className="fa-solid fa-lock" aria-hidden="true" />
            </button>
          )}
        </div>
      </section>
    );
  }

  // Preview rendered under the lock overlay; a click anywhere opens the login
  if (preview) {
    return (
      <section
        data-open-login
        className={`position-relative overflow-hidden ${className}`}
        style={{ cursor: "pointer" }}
        aria-label={label}
      >
        <div
          aria-hidden="true"
          inert
          style={{ pointerEvents: "none", userSelect: "none" }}
        >
          {preview}
        </div>
        {/* Keyboard and screen-reader way in; mouse users click the table */}
        <button
          type="button"
          data-open-login
          className="visually-hidden-focusable btn btn-dark position-absolute top-50 start-50 translate-middle"
        >
          {label}
        </button>
      </section>
    );
  }

  return (
    <section
      className={`position-relative overflow-hidden d-flex flex-column align-items-center justify-content-center text-center py-4 ${className}`}
      aria-label={label}
    >
      <div
        aria-hidden="true"
        className="fs-2 position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
        style={{
          filter: "blur(10px) opacity(1)",
        }}
      >
        Equitypandit
      </div>
      <button
        type="button"
        data-open-login
        className="position-relative btn btn-dark rounded-circle shadow d-inline-flex align-items-center justify-content-center p-3"
        aria-label="Sign in to view this section"
      >
        <i className="fa-solid fa-lock" aria-hidden="true" />
      </button>
      <p className="position-relative small text-body-secondary mt-3 mb-0">
        {label}
      </p>
    </section>
  );
}
