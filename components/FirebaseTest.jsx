"use client";

import { useEffect, useState } from "react";

const LAST_NOTIFICATION_KEY = "ep:last-fcm-notification";

export default function FirebaseTest({
  topic = "fii-dii",
  title = "FII DII Alerts",
}) {
  const [token, setToken] = useState("");
  const [status, setStatus] = useState("");
  const [permission, setPermission] = useState("not checked");
  const [isLoading, setIsLoading] = useState(false);
  const [latestNotification, setLatestNotification] = useState(null);

  async function enableNotifications() {
    setIsLoading(true);
    setStatus("");

    try {
      let nextPermission = getNotificationPermission();

      if (nextPermission === "default") {
        nextPermission = await requestNotificationPermission();
      }

      setPermission(nextPermission);

      if (nextPermission === "denied") {
        setStatus("Notifications are blocked. Allow them from browser site settings, then click Subscribe.");
        return;
      }

      if (nextPermission !== "granted") {
        setStatus("Notification permission was not granted.");
        return;
      }

      const { requestFCMToken } = await import("../lib/firebase");
      const fcmToken = await requestFCMToken();

      if (!fcmToken) {
        setStatus("Notification permission/token not available.");
        return;
      }

      setToken(fcmToken);

      const response = await fetch("/api/firebase/subscribe-topic", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: fcmToken,
          topic,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        setStatus(
          [result?.error, result?.details].filter(Boolean).join(" ") ||
            "Topic subscription failed.",
        );
        return;
      }

      setStatus(`Subscribed to ${result.topic}.`);
    } catch {
      setStatus("Topic subscription failed.");
    } finally {
      setIsLoading(false);
    }
  }

  async function copyToken() {
    if (!token || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }

    await navigator.clipboard.writeText(token);
    setStatus("FCM token copied.");
  }

  useEffect(() => {
    setPermission(getNotificationPermission());
    const notification = getInitialNotification();

    if (notification) {
      setLatestNotification(notification);
      setStatus("Background notification opened.");
    }
  }, []);

  useEffect(() => {
    if (permission !== "granted") return;

    let disposed = false;
    let unsubscribe;

    async function init() {
      const { listenForegroundMessages } = await import("../lib/firebase");
      if (disposed) return;
      unsubscribe = await listenForegroundMessages((payload) => {
        if (disposed) return;
        showNotificationInWidget(payload, setLatestNotification, setStatus);
        showForegroundNotification(payload);
      });
      if (disposed) unsubscribe?.();
    }

    init().catch(() => {
      if (!disposed) setStatus("Foreground notifications are unavailable.");
    });

    return () => {
      disposed = true;
      unsubscribe?.();
    };
  }, [permission]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.serviceWorker) {
      return undefined;
    }

    const handleServiceWorkerMessage = (event) => {
      if (event.data?.type !== "FCM_BACKGROUND_MESSAGE") {
        return;
      }

      console.log("Background message forwarded:", event.data.payload);
      showNotificationInWidget(
        event.data.payload,
        setLatestNotification,
        setStatus,
      );
    };

    navigator.serviceWorker.addEventListener(
      "message",
      handleServiceWorkerMessage,
    );

    return () => {
      navigator.serviceWorker.removeEventListener(
        "message",
        handleServiceWorkerMessage,
      );
    };
  }, []);

  const permissionClassName =
    permission === "granted"
      ? "text-success"
      : permission === "denied"
        ? "text-danger"
        : "text-secondary";

  return (
    <div className="border rounded-1 p-3 bg-body-tertiary">
      <div className="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2">
        <div>
          <h2 className="h6 fw-semibold mb-1">{title}</h2>
          <p className="small text-secondary mb-0">Topic: {topic}</p>
          <p className="small mb-0">
            Permission: <span className={permissionClassName}>{permission}</span>
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={enableNotifications}
          disabled={isLoading}
        >
          {isLoading ? "Subscribing..." : "Subscribe"}
        </button>
      </div>

      {permission === "denied" ? (
        <p className="small text-danger mt-2 mb-0">
          Notifications are blocked for this site. Use the browser site menu and set Notifications to Allow.
        </p>
      ) : null}

      {status ? (
        <p className="small text-secondary mt-2 mb-0">{status}</p>
      ) : null}

      {latestNotification ? (
        <div className="border rounded-1 bg-body mt-3 p-3">
          <strong className="d-block mb-1">Latest Notification</strong>
          <p className="fw-semibold mb-1">{latestNotification.title}</p>
          <p className="small text-secondary mb-0">{latestNotification.body}</p>
        </div>
      ) : null}

      {token && (
        <div className="mt-3">
          <div className="d-flex align-items-center justify-content-between gap-2">
            <strong>FCM Token:</strong>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={copyToken}
            >
              Copy
            </button>
          </div>

          <textarea
            className="form-control mt-2"
            rows={6}
            readOnly
            value={token}
          />
        </div>
      )}
    </div>
  );
}

function getNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }

  return Notification.permission;
}

async function requestNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }

  return Notification.requestPermission();
}


function showNotificationInWidget(payload, setLatestNotification, setStatus) {
  const notification = toNotificationView(payload);
  setLatestNotification(notification);
  saveLastNotification(notification);
  setStatus("Notification received.");
}

function toNotificationView(payload) {
  return {
    title:
      payload?.notification?.title ||
      payload?.data?.title ||
      "EquityPandit",
    body:
      payload?.notification?.body ||
      payload?.data?.body ||
      "You have a new notification.",
  };
}

function getInitialNotification() {
  if (typeof window === "undefined") {
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  const title = params.get("notificationTitle");
  const body = params.get("notificationBody");

  if (title || body) {
    const notification = {
      title: title || "EquityPandit",
      body: body || "You have a new notification.",
    };
    saveLastNotification(notification);
    return notification;
  }

  try {
    const stored = window.localStorage.getItem(LAST_NOTIFICATION_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function saveLastNotification(notification) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(
      LAST_NOTIFICATION_KEY,
      JSON.stringify(notification),
    );
  } catch {
    // Ignore localStorage failures.
  }
}

async function showForegroundNotification(payload) {
  if (typeof window === "undefined" || Notification.permission !== "granted") {
    return;
  }

  const notification = toNotificationView(payload);
  const options = {
    body: notification.body,
    icon: payload?.notification?.icon || "/favicon.ico",
    badge: "/favicon.ico",
    tag: `fii-dii-${Date.now()}`,
    renotify: true,
    requireInteraction: true,
    silent: false,
    data: {
      url: payload?.data?.url || "/fii-dii-data",
    },
  };

  console.log("Showing service worker notification:", notification);

  try {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(notification.title, options);
    const activeNotifications = await registration.getNotifications();
    console.log("Service worker notification shown:", {
      activeCount: activeNotifications.length,
      title: notification.title,
    });
    return;
  } catch (error) {
    console.warn("Service worker notification failed, using direct Notification.", error);
  }

  try {
    new Notification(notification.title, options);
  } catch (error) {
    console.error("Direct notification failed:", error);
  }
}







