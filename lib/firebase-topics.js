"use client";

import { requestFCMToken } from "./firebase";

export function getNotificationPlatform() {
  const platform = globalThis.Capacitor?.getPlatform?.();
  return platform === "android" || platform === "ios" ? platform : "web";
}

// Calling getToken again after a session restore also detects a rotated FCM
// registration token, so the EP API is updated for both fresh and refreshed
// browser registrations.
export async function syncEpcomFirebaseTopics() {
  // A browser can only enable notifications after asking the visitor. Once
  // granted, getToken returns the current registration (including a refreshed
  // token), which is then sent to the EP.com topic API.
  const fcmToken = await requestFCMToken({ requestPermission: true });
  if (!fcmToken) return null;

  const response = await fetch("/api/firebase/topics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      platform: getNotificationPlatform(),
      fcmToken,
      source: "epcom",
    }),
  });
  const result = await response.json().catch(() => null);

  if (!response.ok || result?.status !== true) {
    throw new Error(result?.message || "Could not sync notification topics.");
  }

  return result.data || null;
}
