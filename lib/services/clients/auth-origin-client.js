import "server-only";

import { EP_ORIGIN, EPTOKEN, apiUrl } from "../../server-api-config";
import { createTimeoutSignal } from "./api-timeout";

export class AuthOriginError extends Error {
  constructor(message, { status = null, code = "AUTH_ORIGIN_ERROR", data = null } = {}) {
    super(message);
    this.name = "AuthOriginError";
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

function safeErrorCode(error) {
  return (
    error?.code ||
    error?.cause?.code ||
    error?.cause?.cause?.code ||
    error?.name ||
    "UNKNOWN_ERROR"
  );
}

function logAuthOriginFailure({ path, attempt, startedAt, status, error }) {
  console.error("[ep-origin-auth] request failed", {
    upstream: "EP Origin",
    path,
    attempt,
    durationMs: Date.now() - startedAt,
    status: status || null,
    code: error ? safeErrorCode(error) : status ? `HTTP_${status}` : "UNKNOWN",
  });
}

async function readJsonSafely(response) {
  const text = await response.text().catch(() => "");

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function messageFromPayload(data, fallback) {
  return (
    data?.message ||
    data?.error ||
    data?.detail ||
    (typeof data === "string" ? data : fallback)
  );
}

export function postAuthOrigin(path, body = {}, options = {}) {
  return requestAuthOrigin(path, { ...options, method: "POST", body });
}

export async function requestAuthOrigin(
  path,
  {
    method = "POST",
    body,
    authorization,
    attempt = 1,
    timeoutMs = 8000,
    expectedStatuses = [],
  } = {},
) {
  const startedAt = Date.now();

  if (!EP_ORIGIN || !EPTOKEN) {
    const error = new AuthOriginError("Auth upstream is not configured.", {
      code: "AUTH_CONFIG_MISSING",
    });
    logAuthOriginFailure({ path, attempt, startedAt, error });
    throw error;
  }

  let response;
  const { signal, cleanup } = createTimeoutSignal(timeoutMs);

  try {
    response = await fetch(apiUrl(EP_ORIGIN, path), {
      method,
      cache: "no-store",
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        Accept: "application/json",
        "x-api-key": EPTOKEN,
        ...(authorization ? { Authorization: authorization } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal,
    });
  } catch (error) {
    logAuthOriginFailure({ path, attempt, startedAt, error });
    throw error;
  } finally {
    cleanup();
  }

  const data = await readJsonSafely(response);

  if (expectedStatuses.includes(response.status)) {
    return data;
  }

  if (!response.ok) {
    logAuthOriginFailure({
      path,
      attempt,
      startedAt,
      status: response.status,
    });
    throw new AuthOriginError(
      messageFromPayload(data, `Request failed (${response.status})`),
      {
        status: response.status,
        code: `HTTP_${response.status}`,
        data,
      },
    );
  }

  return data;
}
