"use server";

import { getServerSession } from "../../../lib/auth/server-session";
import { postAuthOrigin } from "../../../lib/services/clients/auth-origin-client";

function requestError(data, status) {
  if (status === 401) {
    return {
      ok: false,
      loginRequired: true,
      message: "Your session has expired. Please sign in again to send your message.",
    };
  }

  const errors = data?.errors ?? data?.data?.errors;
  const fields = errors && typeof errors === "object" ? Object.values(errors).flat() : [errors];
  const message = [...fields, data?.message, data?.error?.message, data?.error, data?.detail]
    .find((value) => typeof value === "string" && value.trim() && !value.trim().startsWith("<"));
  if (message) return { ok: false, message };

  const fallback = {
    403: "Your account does not have permission to send this message.",
    422: "The message was rejected. Please check your description.",
    429: "Too many messages. Please wait a moment before trying again.",
  };
  return {
    ok: false,
    message: fallback[status] || `The contact service could not send your message${status ? ` (HTTP ${status})` : ""}. Please try again later.`,
  };
}

export async function sendContactRequest(description) {
  const session = await getServerSession();
  if (!session?.token) {
    return { ok: false, loginRequired: true, message: "Please sign in to send your message." };
  }

  if (typeof description !== "string" || !description.trim()) {
    return { ok: false, message: "Please enter a description." };
  }

  try {
    const data = await postAuthOrigin(
      "/requests",
      { type: "contact_us", description },
      { authorization: `Bearer ${session.token}` },
    );
    if (data?.success === false || data?.status === false) {
      return requestError(data, data.statusCode);
    }
    return { ok: true, message: "Your message has been sent." };
  } catch (error) {
    if (error.status) return requestError(error.data, error.status);
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return { ok: false, message: "The contact service took too long to respond. Please try again." };
    }
    return { ok: false, message: "Could not reach the contact service. Please try again later." };
  }
}
