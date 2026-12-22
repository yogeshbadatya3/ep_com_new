"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  completeLogout,
  selectAuth,
  selectIsLoginDone,
} from "../../lib/store/auth-slice";

const NOTIFICATION_PREFS_KEY = "ep-notification-topic-prefs";
const NOTIFICATION_TOPICS = [
  { key: "fii_dii", label: "FII DII" },
  { key: "gift_nifty", label: "GIFT Nifty" },
  { key: "sgx_nifty", label: "SGX Nifty" },
  { key: "market_today", label: "Market Today" },
  { key: "prediction", label: "Prediction" },
];

function getDisplayName(user) {
  const rawName =
    user?.name ||
    user?.given_name ||
    user?.firstName ||
    user?.first_name ||
    user?.displayName ||
    "";

  if (
    rawName &&
    rawName !== "undefined" &&
    rawName !== "null" &&
    !rawName.includes("@")
  ) {
    return rawName;
  }

  return "My Account";
}

function getStoredNotificationPrefs() {
  try {
    return JSON.parse(localStorage.getItem(NOTIFICATION_PREFS_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveNotificationPrefs(nextPrefs) {
  try {
    localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(nextPrefs));
  } catch { }
}

function NotificationTopicSwitches() {
  const [prefs, setPrefs] = useState({});
  const [status, setStatus] = useState("");
  const [activeKey, setActiveKey] = useState("");

  useEffect(() => {
    setPrefs(getStoredNotificationPrefs());
    // Warm the SDK when the signed-in menu opens so the permission prompt
    // can follow the user's click without a network round trip.
    import("../../lib/firebase").catch(() => {});
  }, []);

  async function updateSubscription(topic, subscribe) {
    const { requestFCMToken } = await import("../../lib/firebase");
    const token = await requestFCMToken({ requestPermission: true });
    if (!token) throw new Error("Allow browser notifications first.");

    const response = await fetch("/api/firebase/subscribe-topic", {
      method: subscribe ? "POST" : "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, topic }),
    });
    const result = await response.json().catch(() => null);

    if (!response.ok || !result?.success) {
      throw new Error(result?.error || "Could not update notification settings.");
    }
  }

  async function handleTopicChange(topic, checked) {
    setStatus("");
    setActiveKey(topic);
    try {
      await updateSubscription(topic, checked);
      const nextPrefs = { ...prefs, [topic]: checked };
      setPrefs(nextPrefs);
      saveNotificationPrefs(nextPrefs);
      setStatus(checked ? "Subscribed." : "Unsubscribed.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Subscription failed.");
    } finally {
      setActiveKey("");
    }
  }

  return (
    <div className="d-none p-3 border-bottom border-secondary-subtle">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <span className="small fw-semibold text-body-emphasis">
          All notifications
        </span>
        <TopicSwitch
          id="all"
          checked={Boolean(prefs.global)}
          disabled={Boolean(activeKey)}
          onChange={(checked) => handleTopicChange("global", checked)}
        />
      </div>
      <div className="d-grid gap-2">
        {NOTIFICATION_TOPICS.map((topic) => (
          <label
            className="d-flex align-items-center justify-content-between gap-3 small"
            htmlFor={`notification-topic-${topic.key}`}
            key={topic.key}
          >
            <span className="text-body-secondary">{topic.label}</span>
            <TopicSwitch
              id={topic.key}
              checked={Boolean(prefs[topic.key])}
              disabled={Boolean(activeKey)}
              onChange={(checked) => handleTopicChange(topic.key, checked)}
            />
          </label>
        ))}
      </div>
      {status ? <p className="small text-body-secondary mt-2 mb-0">{status}</p> : null}
    </div>
  );
}

function TopicSwitch({ id, checked, disabled, onChange }) {
  return (
    <span className="form-check form-switch m-0">
      <input
        className="form-check-input"
        type="checkbox"
        role="switch"
        id={`notification-topic-${id}`}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </span>
  );
}

export function HeaderAuthButton() {
  const dispatch = useDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const isLoggedIn = useSelector(selectIsLoginDone);
  const user = useSelector((state) => selectAuth(state).user);
  const [hasMounted, setHasMounted] = useState(false);
  const [showConfirmLogout, setShowConfirmLogout] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Lets other menus (account page) open the same sign-out confirmation.
  useEffect(() => {
    const openConfirmLogout = () => setShowConfirmLogout(true);
    window.addEventListener("ep:open-logout", openConfirmLogout);
    return () =>
      window.removeEventListener("ep:open-logout", openConfirmLogout);
  }, []);

  useEffect(() => {
    if (!showConfirmLogout) return;

    const body = document.body;
    const html = document.documentElement;

    const previousBodyOverflow = body.style.overflow;
    const previousHtmlOverflow = html.style.overflow;

    body.style.overflow = "hidden";
    html.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowConfirmLogout(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      body.style.overflow = previousBodyOverflow;
      html.style.overflow = previousHtmlOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showConfirmLogout]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const closeMenu = (event) => {
      if (!menuRef.current?.contains(event.target)) setIsMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };

    document.addEventListener("mousedown", closeMenu);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeMenu);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isMenuOpen]);

  if (!hasMounted) {
    return null;
  }

  if (!isLoggedIn) {
    return (
      <button
        className="btn btn-primary btn-sm rounded-3 px-3 fw-semibold text-nowrap"
        onClick={() => window.dispatchEvent(new Event("ep:open-login"))}
        type="button"
      >
        Sign in
      </button>
    );
  }

  const displayName = getDisplayName(user);
  // First letter of the name (or email) for the round avatar.
  const initial = (
    displayName !== "My Account" ? displayName : user?.email || ""
  )
    .trim()
    .charAt(0)
    .toUpperCase();

  async function handleConfirmLogout() {
    setShowConfirmLogout(false);
    setIsMenuOpen(false);
    // Account pages (/user/...) need a signed-in user, so they go home
    // straight away, before the sign-out request finishes. Any other page
    // stays where it is.
    await dispatch(completeLogout());
    if (pathname?.startsWith("/user/")) {
      window.location.assign("/");
      return;
    }
    window.location.reload();
  }

  return (
    <>
      <div className="position-relative d-inline-flex" ref={menuRef}>
        <button
          className="border-0 bg-transparent text-white d-inline-flex align-items-center gap-1 fw-semibold small p-0"
          title={displayName}
          type="button"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-label="Open account menu"
          aria-expanded={isMenuOpen}
          aria-haspopup="menu"
        >
          <span
            className="rounded-circle bg-primary text-white fw-semibold d-inline-flex align-items-center justify-content-center"
            style={{ width: 32, height: 32, fontSize: "14px" }}
            aria-hidden="true"
          >
            {initial || <i className="fa-solid fa-user" />}
          </span>
          <i
            className={`fa-solid fa-chevron-${isMenuOpen ? "up" : "down"} text-white-50`}
            style={{ fontSize: "9px" }}
            aria-hidden="true"
          />
        </button>

        {isMenuOpen ? (
          <div
            className="position-absolute end-0 mt-2 bg-body text-body rounded-3 shadow-lg border border-secondary-subtle overflow-hidden"
            style={{ top: "100%", width: 280, zIndex: 100001 }}
            role="menu"
          >
            <div className="p-3 border-bottom border-secondary-subtle">
              <div className="fw-semibold text-body-emphasis text-truncate">
                {displayName}
              </div>
              {user?.email ? (
                <small
                  className="d-block small text-body-secondary text-truncate"
                  title={user.email}
                >
                  {user.email}
                </small>
              ) : null}
            </div>
            <NotificationTopicSwitches />
            <div className="">
              <Link
                href="/user/profile"
                className="btn w-100 d-flex align-items-center gap-2 text-start rounded-3 px-3 text-body text-decoration-none"
                onClick={() => setIsMenuOpen(false)}
                role="menuitem"
              >
                <i className="fa-solid fa-user" aria-hidden="true" /> My Profile
              </Link>
              {/* Watchlist page turned off for now
              <Link href="/user/watchlist" className="btn w-100 d-flex align-items-center gap-2 text-start rounded-3 px-3 text-body text-decoration-none" onClick={() => setIsMenuOpen(false)} role="menuitem">
                <i className="fa-solid fa-bookmark" aria-hidden="true" /> My Watchlist
              </Link> */}
              <button
                type="button"
                className="btn w-100 d-flex align-items-center gap-2 text-start rounded-3 px-3 text-danger"
                onClick={() => {
                  setIsMenuOpen(false);
                  setShowConfirmLogout(true);
                }}
                role="menuitem"
              >
                <i
                  className="fa-solid fa-right-from-bracket"
                  aria-hidden="true"
                />{" "}
                Sign Out
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {showConfirmLogout ? (
        <div
          className="modal fade show d-block bg-dark bg-opacity-50 position-fixed top-0 start-0 w-100 h-100"
          style={{ zIndex: 100000 }}
          role="dialog"
          aria-modal="true"
          onClick={() => setShowConfirmLogout(false)}
        >
          <div
            className="modal-dialog modal-dialog-centered mx-auto px-3"
            style={{ maxWidth: "380px" }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-content border-0 border-secondary-subtle shadow-lg rounded-3 overflow-hidden bg-body text-body text-center p-4">
              <div className="mb-3">
                <div
                  className="bg-danger bg-opacity-10 text-danger rounded-circle d-inline-flex align-items-center justify-content-center mb-2"
                  style={{ width: "52px", height: "52px" }}
                >
                  <i className="fa-solid fa-right-from-bracket fs-4" />
                </div>
                <h3 className="fs-5 fw-bold text-body-emphasis mb-1">
                  Sign Out
                </h3>
                <p className="text-body-secondary small mb-0">
                  Are you sure you want to sign out of{" "}
                  <strong className="text-body-emphasis">{displayName}</strong>?
                </p>
              </div>
              <div className="d-flex gap-2 justify-content-center">
                <button
                  type="button"
                  className="btn btn-secondary-subtle border-secondary-subtle text-body rounded-3 fw-medium flex-grow-1 py-2"
                  onClick={() => setShowConfirmLogout(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger rounded-3 fw-semibold flex-grow-1 py-2 shadow-sm"
                  onClick={handleConfirmLogout}
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
