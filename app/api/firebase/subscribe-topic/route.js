import { NextResponse } from "next/server";
import { createSign } from "node:crypto";

export const runtime = "nodejs";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const FCM_TOPIC_ORIGIN = "https://fcm.googleapis.com/v1";
const FIREBASE_MESSAGING_SCOPE =
  "https://www.googleapis.com/auth/firebase.messaging";
const TOPIC_PATTERN = /^[a-zA-Z0-9-_.~%]+$/;

export async function POST(request) {
  try {
    const { token, topic } = await request.json();
    const safeTopic = String(topic || "").trim();

    if (!token || typeof token !== "string") {
      return NextResponse.json(
        { success: false, error: "FCM token missing." },
        { status: 400 },
      );
    }

    if (!safeTopic || !TOPIC_PATTERN.test(safeTopic)) {
      return NextResponse.json(
        { success: false, error: "Invalid Firebase topic." },
        { status: 400 },
      );
    }

    const accessToken = await getFirebaseAccessToken();
    const serviceAccount = getFirebaseServiceAccount();
    const url = `${FCM_TOPIC_ORIGIN}/projects/${encodeURIComponent(
      serviceAccount.projectId,
    )}/registrations/${encodeURIComponent(
      token,
    )}/topicSubscriptions?topicName=${encodeURIComponent(safeTopic)}`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
      cache: "no-store",
    });

    if (!response.ok) {
      const message = await response.text();

      if (response.status === 409 && /ALREADY_EXISTS/i.test(message)) {
        return NextResponse.json({ success: true, topic: safeTopic });
      }

      return NextResponse.json(
        {
          success: false,
          error: "Firebase topic subscription failed.",
          details: getSafeFirebaseError(message),
        },
        { status: response.status },
      );
    }

    return NextResponse.json({ success: true, topic: safeTopic });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Firebase topic subscription failed.",
      },
      { status: 500 },
    );
  }
}


export async function DELETE(request) {
  try {
    const { token, topic } = await request.json();
    const safeTopic = String(topic || "").trim();

    if (!token || typeof token !== "string") {
      return NextResponse.json(
        { success: false, error: "FCM token missing." },
        { status: 400 },
      );
    }

    if (!safeTopic || !TOPIC_PATTERN.test(safeTopic)) {
      return NextResponse.json(
        { success: false, error: "Invalid Firebase topic." },
        { status: 400 },
      );
    }

    const accessToken = await getFirebaseAccessToken();
    const serviceAccount = getFirebaseServiceAccount();
    const url = `${FCM_TOPIC_ORIGIN}/projects/${encodeURIComponent(
      serviceAccount.projectId,
    )}/registrations/${encodeURIComponent(
      token,
    )}/topicSubscriptions/${encodeURIComponent(safeTopic)}`;
    const response = await fetch(url, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    if (!response.ok && response.status !== 404) {
      const message = await response.text();

      return NextResponse.json(
        {
          success: false,
          error: "Firebase topic unsubscribe failed.",
          details: getSafeFirebaseError(message),
        },
        { status: response.status },
      );
    }

    return NextResponse.json({ success: true, topic: safeTopic });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Firebase topic unsubscribe failed.",
      },
      { status: 500 },
    );
  }
}
async function getFirebaseAccessToken() {
  const serviceAccount = getFirebaseServiceAccount();
  const now = Math.floor(Date.now() / 1000);
  const header = {
    alg: "RS256",
    typ: "JWT",
  };
  const payload = {
    iss: serviceAccount.clientEmail,
    scope: FIREBASE_MESSAGING_SCOPE,
    aud: GOOGLE_TOKEN_URL,
    iat: now,
    exp: now + 3600,
  };
  const unsignedJwt = `${base64Url(JSON.stringify(header))}.${base64Url(
    JSON.stringify(payload),
  )}`;
  const signature = createSign("RSA-SHA256")
    .update(unsignedJwt)
    .sign(serviceAccount.privateKey, "base64url");
  const assertion = `${unsignedJwt}.${signature}`;
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Firebase service account auth failed.");
  }

  const json = await response.json();

  if (!json?.access_token) {
    throw new Error("Firebase access token missing.");
  }

  return json.access_token;
}

function getFirebaseServiceAccount() {
  const encodedJson = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const parsed = encodedJson
    ? JSON.parse(Buffer.from(encodedJson, "base64").toString("utf8"))
    : rawJson
      ? JSON.parse(rawJson)
      : null;
  const clientEmail =
    parsed?.client_email || process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey =
    parsed?.private_key || process.env.FIREBASE_PRIVATE_KEY;
  const projectId =
    parsed?.project_id ||
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

  if (!clientEmail || !privateKey || !projectId) {
    throw new Error("Firebase service account env missing.");
  }

  return {
    clientEmail,
    privateKey: String(privateKey).replace(/\\n/g, "\n"),
    projectId,
  };
}

function base64Url(value) {
  return Buffer.from(value).toString("base64url");
}

function getSafeFirebaseError(message) {
  try {
    const parsed = JSON.parse(message);

    return parsed?.error?.message || parsed?.error || message;
  } catch {
    return message;
  }
}

