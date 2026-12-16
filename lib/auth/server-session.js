import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { EPTOKEN } from "../server-api-config";

export const AUTH_SESSION_COOKIE = "ep-auth-session";
const SESSION_SECONDS = 60 * 60 * 24;

function sign(value) {
  return createHmac("sha256", EPTOKEN).update(value).digest("base64url");
}

function getExpiry(token) {
  const oneDayFromNow = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  try {
    const payload = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString("utf8"),
    );
    const tokenExpiry = Number(payload.exp);
    return Number.isFinite(tokenExpiry) && tokenExpiry > 0
      ? Math.min(tokenExpiry, oneDayFromNow)
      : oneDayFromNow;
  } catch {
    return oneDayFromNow;
  }
}

function readTokenProfile(token) {
  try {
    return JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString("utf8"),
    );
  } catch {
    return {};
  }
}

export function getPublicAuthUser(user, token, source) {
  const claims = readTokenProfile(token);
  const profile = { ...claims, ...(user || {}) };
  const email = profile.email || profile.user_email || "";
  const name =
    profile.name ||
    profile.fullName ||
    profile.full_name ||
    [
      profile.firstName || profile.first_name || profile.given_name,
      profile.middle_name,
      profile.lastName || profile.last_name || profile.family_name,
    ]
      .filter(Boolean)
      .join(" ") ||
    (source === "emailOtp" ? String(email).split("@")[0] : "");

  return {
    id: profile.id || profile.sub || "",
    name: String(name || "").trim(),
    email,
    firstName: profile.firstName || profile.first_name || profile.given_name || "",
    lastName: profile.lastName || profile.last_name || profile.family_name || "",
    mobile: String(profile.mobile || ""),
    gender: profile.gender || "",
    country: profile.country || "",
    state: profile.state || "",
    city: profile.city || "",
    dob: profile.dob || "",
    source: source || profile.source || "",
    socialProvider: profile.socialProvider || profile.social_provider || "",
    googleProviderId: profile.googleProviderId || profile.google_provider_id || "",
  };
}

export async function setAuthSessionCookie(token, user, source) {
  if (!token) return;
  const expiresAt = getExpiry(token);
  const payload = Buffer.from(
    JSON.stringify({
      expiresAt,
      token,
      user: getPublicAuthUser(user, token, source),
    }),
  ).toString("base64url");
  const value = `${payload}.${sign(payload)}`;
  const cookieStore = await cookies();
  cookieStore.set(AUTH_SESSION_COOKIE, value, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt * 1000),
  });
}

export async function clearAuthSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}

export async function getServerSession() {
  try {
    const cookieStore = await cookies();
    const value = cookieStore.get(AUTH_SESSION_COOKIE)?.value || "";
    const [payload, signature, extra] = value.split(".");
    if (!payload || !signature || extra) return null;
    const expected = Buffer.from(sign(payload));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      return null;
    }
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (
      !Number.isInteger(session.expiresAt) ||
      session.expiresAt <= Math.floor(Date.now() / 1000) ||
      !session.token
    ) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}
