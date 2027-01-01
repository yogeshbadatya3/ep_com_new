"use server";

import { createHmac, timingSafeEqual } from "node:crypto";
import { EPTOKEN } from "../server-api-config";
import {
  AuthOriginError,
  postAuthOrigin,
  requestAuthOrigin,
} from "./clients/auth-origin-client";
import {
  clearAuthSessionCookie,
  getPublicAuthUser,
  getServerSession,
  setAuthSessionCookie,
} from "../auth/server-session";

const TOKEN_FIELD_NAMES = new Set([
  "token",
  "accesstoken",
  "jwt",
  "authtoken",
  "sessiontoken",
]);

function findToken(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 6) return "";

  const entries = Array.isArray(value)
    ? value.map((item, index) => [String(index), item])
    : Object.entries(value);

  for (const [key, candidate] of entries) {
    if (!TOKEN_FIELD_NAMES.has(key.replace(/[_-]/g, "").toLowerCase())) continue;
    if (typeof candidate === "string" && candidate.trim()) return candidate;
    const nested = findToken(candidate, depth + 1);
    if (nested) return nested;
  }

  for (const [, candidate] of entries) {
    const nested = findToken(candidate, depth + 1);
    if (nested) return nested;
  }

  return "";
}

function extractToken(data) {
  return findToken(data).replace(/^Bearer\s+/i, "").trim();
}

function extractUser(data) {
  return data?.user || data?.data?.user || data?.data || data || {};
}

async function postAuthWithFallback(paths, body) {
  let firstError;
  for (const [index, path] of paths.entries()) {
    try {
      return await postAuthOrigin(path, body, { attempt: index + 1 });
    } catch (error) {
      firstError ||= error;
    }
  }
  throw firstError || new Error("Authentication request failed.");
}

export async function sendMobileOtp(countryCode, mobile) {
  return postAuthOrigin(
    "/users/login",
    {
      countryCode,
      mobile,
      registeredVia: "web",
      otpVia: "text",
      source: "EPCOM",
    },
    { attempt: 1 },

  );
}

export async function resendMobileOtp(countryCode, mobile) {
  return postAuthOrigin(
    "/users/resend-otp",
    { countryCode, mobile, otpVia: "text" },
    { attempt: 1 },
  );
}

export async function getSessionUser() {
  const session = await getServerSession();
  return session?.user || null;
}

async function requestWithSession(path, { method = "GET", body } = {}) {
  const session = await getServerSession();

  if (!session?.token) {
    return { ok: false, status: 401, data: null, message: "Please sign in to continue." };
  }

  try {
    const data = await requestAuthOrigin(path, {
      method,
      body,
      authorization: `Bearer ${session.token}`,
    });

    return { ok: true, status: 200, data, message: data?.message || "" };
  } catch (error) {
    if (error instanceof AuthOriginError && error.status) {
      return { ok: false, status: error.status, data: error.data, message: error.message };
    }

    return { ok: false, status: 502, data: null, message: "Unable to reach the server." };
  }
}

function toCoCode(value) {
  const coCode = String(value ?? "").trim();
  return /^\d+$/.test(coCode) ? Number(coCode) : coCode;
}

export async function getProfile() {
  return requestWithSession("/users/profile");
}

function normalizeProfileDob(value) {
  const match = String(value ?? "").trim().match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/);
  if (!match) return "";
  const [year, month, day] = match[1].split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) return "";
  return match[1];
}

export async function updateProfile({
  firstName,
  lastName,
  gender,
  country,
  state,
  city,
  email,
  dob,
  hasGst,
  gstCompanyName,
  gstNumber,
  gstCompanyAddress,
} = {}) {
  // Mobile numbers are added through the OTP flow, never an unverified edit.
  return requestWithSession("/users", {
    method: "PUT",
    body: {
      firstName,
      ...(String(lastName ?? "").trim()
        ? { lastName: String(lastName).trim() }
        : {}),
      gender,
      ...(normalizeProfileDob(dob) ? { dob: normalizeProfileDob(dob) } : {}),
      country,
      state,
      city,
      email,
      isHaveGstRegistration: Boolean(hasGst),
      ...(hasGst
        ? {
            companyName: String(gstCompanyName ?? "").trim(),
            gstNumber: String(gstNumber ?? "").trim(),
            companyAddress: String(gstCompanyAddress ?? "").trim(),
          }
        : {}),
    },
  });
}

export async function updateUserByNumber(userId, { firstName, email, state, registerWith } = {}) {
  const userNumber = String(userId ?? "").trim();
  if (!/^\d+$/.test(userNumber)) {
    return { ok: false, status: 400, data: null, message: "A valid user number is required." };
  }

  return requestWithSession(`/users/number/${encodeURIComponent(userNumber)}`, {
    method: "PUT",
    body: {
      firstName,
      email,
      state,
      isTermAndConditionAccepted: 1,
      registerWith: registerWith === "google" ? "google" : "manual",
    },
  });
}

export async function getWatchlist() {
  return requestWithSession("/watchlist");
}

export async function saveWatchlistTab(
  tab,
  stocks = [],
  { isDeleted = false, stockName } = {},
) {
  const tabNumber = Number(tab);
  const normalizedStocks = stocks
    .map((stock) =>
      typeof stock === "string" || typeof stock === "number"
        ? String(stock).trim()
        : String(stock?.coCode ?? stock?.co_code ?? stock?.Co_Code ?? "").trim(),
    )
    .filter(Boolean);

  return requestWithSession("/watchlist", {
    method: "PATCH",
    body: {
      tab: tabNumber,
      stocks: normalizedStocks,
      isDeleted: Boolean(isDeleted),
      stockName:
        String(stockName || "").trim() ||
        (tabNumber === 1 ? "My Watchlist" : `Watchlist ${tabNumber}`),
    },
  });
}

export async function removeWatchlistStock(tab, coCode) {
  const response = await requestWithSession("/watchlist", {
    method: "DELETE",
    body: { tab: Number(tab), coCode: toCoCode(coCode) },
  });

  // A delete of a stock that is already absent is a successful no-op. Treat
  // the API's explicit not-in-tab response as success so the UI can discard
  // the stale row instead of restoring it after the request.
  if (
    !response?.ok &&
    /stock is not in this watchlist tab/i.test(response?.message || "")
  ) {
    return { ...response, ok: true, alreadyRemoved: true };
  }

  return response;
}

async function verifyMobileOtpImpl(countryCode, mobile, otp) {
  const data = await postAuthOrigin(
    "/users/otp-verify",
    { countryCode, mobile, otp },
    { attempt: 1 },
  );
  if (data?.status === false || data?.success === false) {
    return { actionError: data?.message || "Wrong OTP. Please try again." };
  }
  const verifiedUser = extractUser(data);
  if (
    data?.status !== false &&
    data?.success !== false &&
    verifiedUser.authentication === null
  ) {
    const userTempId = String(verifiedUser.id ?? "").trim();
    if (!userTempId) {
      throw new Error("OTP verification did not return a user ID.");
    }

    const details = Object.fromEntries(
      ["firstName", "email", "dob", "emailToken", "state", "registerWith"]
        .filter((key) => verifiedUser[key] != null)
        .map((key) => [key, verifiedUser[key]]),
    );
    // Keep proof of OTP verification so the visitor can enter their details
    // without having to submit an already-consumed OTP again.
    const payload = Buffer.from(JSON.stringify({
      ...details,
      id: userTempId,
      mobile,
      expiresAt: Math.floor(Date.now() / 1000) + 10 * 60,
    })).toString("base64url");
    const proof = `${payload}.${signMobileProfile(payload)}`;
    return {
      authenticated: false,
      requiresDetails: true,
      proof,
      details: { firstName: details.firstName || "", email: details.email || "", state: details.state || "", dob: details.dob || "" },
    };
  }
  return finishMobileSession(data, verifiedUser, mobile);
}

// Server actions hide thrown errors in production and expose only a digest.
// Return expected OTP rejections as data so the client can show the API message.
export async function verifyMobileOtp(countryCode, mobile, otp) {
  try {
    return await verifyMobileOtpImpl(countryCode, mobile, otp);
  } catch (error) {
    if (error instanceof AuthOriginError && error.status >= 400 && error.status < 500) {
      return { actionError: error.message || "Wrong OTP. Please try again." };
    }
    // The upstream may also return an unsuccessful status in a 200 response.
    if (error?.message && /wrong\s*otp|invalid\s*otp|otp.*incorrect/i.test(error.message)) {
      return { actionError: error.message };
    }
    console.error("[ep-origin-auth] OTP verification failed", {
      code: error?.code || error?.name || "UNKNOWN_ERROR",
    });
    return { actionError: "Unable to verify OTP. Please try again." };
  }
}

function signMobileProfile(payload) {
  return createHmac("sha256", EPTOKEN).update(`mobile-profile:${payload}`).digest("base64url");
}

async function completeMobileOtpProfileImpl(proof, details = {}) {
  let verified;
  try {
    const [payload, signature, extra] = String(proof || "").split(".");
    if (!payload || !signature || extra) throw new Error();
    const expected = Buffer.from(signMobileProfile(payload));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) throw new Error();
    verified = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!verified.id || !Number.isInteger(verified.expiresAt) || verified.expiresAt <= Math.floor(Date.now() / 1000)) throw new Error();
  } catch {
    throw new Error("Your verification has expired. Please request a new OTP.");
  }
  const firstName = String(details.firstName || "").trim();
  const email = String(details.email || "").trim();
  const state = String(details.state || "").trim();
  if (!firstName) throw new Error("Please enter your first name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Please enter a valid email address.");
  if (!state) throw new Error("Please enter your state.");
  const body = {
    firstName, email, state,
    ...(details.dob ? { dob: details.dob } : {}),
    ...(verified.emailToken ? { emailToken: verified.emailToken } : {}),
    registerWith: "manual",
    isTermAndConditionAccepted: 1,
  };
  const data = await requestAuthOrigin(`/users/number/${encodeURIComponent(verified.id)}`, { method: "PUT", body });
  return finishMobileSession(data, { id: verified.id, ...body }, verified.mobile);
}

// Server actions hide thrown errors in production and return only a digest.
// Return expected authentication failures as data so the UI can show the
// message supplied by the auth backend.
export async function completeMobileOtpProfile(proof, details = {}) {
  try {
    return await completeMobileOtpProfileImpl(proof, details);
  } catch (error) {
    return { actionError: error?.message || "Unable to save your details." };
  }
}

async function finishMobileSession(data, verifiedUser, mobile) {
  if (data?.status === false || data?.success === false) {
    throw new Error(data?.message || "Unable to complete sign-in.");
  }
  const token = extractToken(data);
  if (!token) {
    console.error("[ep-origin-auth] OTP verification response has no session token", data);
    throw new Error(`OTP verification response: ${JSON.stringify(data)}`);
  }

  const user = { ...verifiedUser, ...extractUser(data), mobile };
  await setAuthSessionCookie(token, user, "mobileOtp");
  return {
    authenticated: true,
    user: getPublicAuthUser(user, token, "mobileOtp"),
    source: "mobileOtp",
  };
}

export async function socialLogin(socialProvider, idToken, userInfo = {}) {
  const source =
    userInfo?.source ||
    (socialProvider === "google" ? "google" : socialProvider);
  const data = await postAuthOrigin(
    "/users/social-login",
    {
      token: idToken,
      registeredVia: "web",
      source,
      referredBy: userInfo?.referredBy || "",
    },
    { attempt: 1 },
  );
  if (data?.status === false || data?.success === false) {
    throw new Error(data?.message || "Google sign-in was not completed.");
  }
  const token = extractToken(data);
  const apiUser = extractUser(data);
  let googleProfile = {};
  if (socialProvider === "google") {
    try {
      // The origin has already accepted this Google credential. Use its
      // display fields when the API returns an incomplete temporary profile.
      googleProfile = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString("utf8"));
    } catch {
      // The API profile remains usable if the credential is not a JWT.
    }
  }
  const user = {
    ...apiUser,
    id: apiUser.id ?? apiUser.userTempId ?? "",
    name: apiUser.name || googleProfile.name || "",
    email: apiUser.email || googleProfile.email || "",
    firstName: apiUser.firstName || googleProfile.given_name || "",
    lastName: apiUser.lastName || googleProfile.family_name || "",
    socialProvider,
  };
  const publicUser = getPublicAuthUser(user, token, source);
  if (socialProvider === "google" && publicUser.id) {
    publicUser.profileProof = createGoogleProfileProof({ user: publicUser, stage: "profile" }, 24 * 60 * 60);
  }

  // Some social-login responses confirm the identity but do not include an
  // EquityPandit session token. This is still a completed Google sign-in for
  // client-side login state (and its login-gated UI). Do not turn it into a
  // visible sign-in error; only create the httpOnly server session when a
  // token is actually available.
  if (!token) {
    await clearAuthSessionCookie();
    return {
      authenticated: true,
      clientOnly: true,
      user: { ...publicUser, clientOnly: true },
      source,
    };
  }

  await setAuthSessionCookie(token, user, source);
  return {
    authenticated: true,
    user: publicUser,
    source,
  };
}

function createGoogleProfileProof(value, seconds = 600) {
  const payload = Buffer.from(JSON.stringify({ ...value, expiresAt: Math.floor(Date.now() / 1000) + seconds })).toString("base64url");
  const signature = createHmac("sha256", EPTOKEN).update(`google-profile:${payload}`).digest("base64url");
  return `${payload}.${signature}`;
}

function readGoogleProfileProof(proof, stage) {
  try {
    const [payload, signature, extra] = String(proof || "").split(".");
    if (!payload || !signature || extra) throw new Error();
    const expected = Buffer.from(createHmac("sha256", EPTOKEN).update(`google-profile:${payload}`).digest("base64url"));
    const actual = Buffer.from(signature);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error();
    const value = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!value.user?.id || value.stage !== stage || !Number.isInteger(value.expiresAt) || value.expiresAt <= Math.floor(Date.now() / 1000)) throw new Error();
    return value;
  } catch {
    throw new Error("Please sign in with Google again to verify your mobile number.");
  }
}

async function sendProfileMobileOtpImpl(profileProof, { mobile, firstName, state, dob } = {}) {
  let user;
  if (profileProof) {
    user = readGoogleProfileProof(profileProof, "profile").user;
  } else {
    const session = await getServerSession();
    if (session?.user?.source !== "google" || !session.user.id) {
      throw new Error("Please sign in with Google again to verify your mobile number.");
    }
    user = session.user;
  }
  const number = String(mobile || "").trim();
  if (!/^\d{10}$/.test(number)) throw new Error("Please enter a valid 10-digit mobile number.");
  const name = String(firstName || user.firstName || user.name || "").trim();
  const userState = String(state || user.state || "").trim();
  if (!name || !userState) throw new Error("Please enter your first name and state before verifying your mobile number.");
  const response = await requestAuthOrigin(`/users/email/${encodeURIComponent(user.id)}`, {
    method: "PUT",
    body: { firstName: name, countryCode: "+91", mobile: Number(number), state: userState, ...(dob ? { dob } : {}), otpVia: "whatsapp", isTermAndConditionAccepted: 1 },
  });
  if (response?.status === false || response?.success === false) throw new Error(response?.message || "Unable to send OTP.");
  return {
    verificationProof: createGoogleProfileProof({ user: { ...user, firstName: name, state: userState }, mobile: number, stage: "mobile-otp" }),
    message: response?.message || "OTP sent to your mobile number.",
  };
}

export async function sendProfileMobileOtp(...args) {
  try {
    return await sendProfileMobileOtpImpl(...args);
  } catch (error) {
    return { actionError: error?.message || "Unable to send OTP." };
  }
}

async function resendProfileMobileOtpImpl(verificationProof) {
  const verified = readGoogleProfileProof(verificationProof, "mobile-otp");
  const response = await resendMobileOtp("+91", verified.mobile);
  if (response?.status === false || response?.success === false) throw new Error(response?.message || "Unable to resend OTP.");
  return { message: response?.message || "OTP resent to your mobile number." };
}

export async function resendProfileMobileOtp(...args) {
  try {
    return await resendProfileMobileOtpImpl(...args);
  } catch (error) {
    return { actionError: error?.message || "Unable to resend OTP." };
  }
}

async function verifyProfileMobileOtpImpl(verificationProof, otp) {
  const verified = readGoogleProfileProof(verificationProof, "mobile-otp");
  if (!/^\d{4}$/.test(String(otp || ""))) throw new Error("Please enter the 4-digit OTP.");
  const data = await postAuthOrigin("/users/otp-verify", { countryCode: "+91", mobile: verified.mobile, otp });
  if (data?.status === false || data?.success === false) throw new Error(data?.message || "Invalid OTP. Please try again.");
  const token = extractToken(data);
  if (!token) throw new Error("Mobile verification did not complete. Please try again.");
  const profile = extractUser(data);
  const identity = getPublicAuthUser(profile, token, "google");
  const sameAccount = identity.email && verified.user.email
    ? identity.email.toLowerCase() === verified.user.email.toLowerCase()
    : String(identity.id || "") === String(verified.user.id);
  if (!sameAccount) {
    throw new Error("This mobile number belongs to another account. Please use a different number.");
  }
  const populated = Object.fromEntries(Object.entries(profile).filter(([, value]) => value != null && value !== ""));
  const user = { ...verified.user, ...populated, email: verified.user.email || profile.email, mobile: verified.mobile, socialProvider: "google" };
  await setAuthSessionCookie(token, user, "google");
  return { user: getPublicAuthUser(user, token, "google"), message: "Mobile number verified successfully." };
}

export async function verifyProfileMobileOtp(...args) {
  try {
    return await verifyProfileMobileOtpImpl(...args);
  } catch (error) {
    return { actionError: error?.message || "Unable to verify OTP." };
  }
}

export async function logoutApi() {
  const session = await getServerSession();
  await clearAuthSessionCookie();

  if (session?.token) {
    postAuthOrigin(
      "/auth/logout",
      {},
      {
        authorization: `Bearer ${session.token}`,
        attempt: 1,
        expectedStatuses: [401],
      },
    ).catch((error) => {
      console.error("[ep-origin-auth] logout cleanup failed", {
        code: error?.code || error?.name || "UNKNOWN_ERROR",
      });
    });
  }
}
