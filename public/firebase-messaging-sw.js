importScripts(
  "https://www.gstatic.com/firebasejs/12.4.0/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/12.4.0/firebase-messaging-compat.js"
);

firebase.initializeApp({
  apiKey: "AIzaSyAOo4x807kza91uscrjaWLpQ7fPmHb7zq8",
  authDomain: "topic-subscription-d75a2.firebaseapp.com",
  projectId: "topic-subscription-d75a2",
  storageBucket: "topic-subscription-d75a2.firebasestorage.app",
  messagingSenderId: "21605669751",
  appId: "1:21605669751:web:19dcbc9c7f7b21f01f9f72",
});

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log("Received background message: ", payload);
  return showPushNotification(payload);
});

self.addEventListener("push", (event) => {
  if (!event.data) {
    return;
  }

  const payload = parsePushPayload(event.data);

  if (!payload) {
    return;
  }

  console.log("Received raw push message: ", payload);
  event.waitUntil(showPushNotification(payload));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = event.notification.data?.url || "/fii-dii-data";

  event.waitUntil(clients.openWindow(url));
});

function showPushNotification(payload) {
  const notification = getNotificationPayload(payload);

  return self.registration.showNotification(notification.title, {
    body: notification.body,
    icon: notification.icon,
    badge: notification.badge,
    data: {
      url: notification.url,
    },
  });
}

function getNotificationPayload(payload) {
  const notification = payload.notification || payload.data?.notification || {};
  const data = payload.data || {};

  return {
    title: notification.title || data.title || "EquityPandit",
    body: notification.body || data.body || "You have a new notification.",
    icon: notification.icon || data.icon || "/favicon.ico",
    badge: data.badge || "/favicon.ico",
    url: data.url || "/fii-dii-data",
  };
}

function parsePushPayload(data) {
  try {
    return data.json();
  } catch {
    try {
      return JSON.parse(data.text());
    } catch {
      return null;
    }
  }
}
