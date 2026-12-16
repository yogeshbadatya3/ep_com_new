"use client";

import { getAuth } from "firebase/auth";
import { getApps, initializeApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
} from "firebase/messaging";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId:
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export const firebaseApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp(firebaseConfig);

export async function requestFCMToken({ requestPermission = false } = {}) {
  try {
    if (typeof window === "undefined") return null;

    const supported = await isSupported();

    if (!supported) {
      console.log("Firebase messaging not supported.");
      return null;
    }

    if (!("Notification" in window)) {
      console.log("Browser notifications are not supported.");
      return null;
    }

    if (Notification.permission === "default" && requestPermission) {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        console.log("Notification permission was not granted.");
        return null;
      }
    }

    if (Notification.permission !== "granted") {
      console.log("Notification permission is not granted.");
      return null;
    }

    const registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js"
    );

    const messaging = getMessaging(firebaseApp);

    const token = await getToken(messaging, {
      vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (!token) {
      console.log("No FCM token generated.");
      return null;
    }

    console.log("FCM Token:", token);

    return token;
  } catch (error) {
    console.error("FCM token error:", error);
    return null;
  }
}

export async function listenForegroundMessages(callback) {
  const supported = await isSupported();

  if (!supported) return;

  const messaging = getMessaging(firebaseApp);

  return onMessage(messaging, (payload) => {
    console.log("Foreground message:", payload);

    callback?.(payload);
  });
}

export const firebaseAuth = getAuth(firebaseApp);
