import { NextResponse } from "next/server";
import { getServerSession } from "../../../../lib/auth/server-session";
import {
  AuthOriginError,
  requestAuthOrigin,
} from "../../../../lib/services/clients/auth-origin-client";

export const runtime = "nodejs";

const PLATFORMS = new Set(["web", "android", "ios"]);

// The application session token is intentionally stored in an httpOnly cookie.
// This same-origin proxy keeps it out of client-side JavaScript while sending
// the required Bearer token to the EP API.
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ status: false, message: "Invalid request body." }, { status: 400 });
  }

  const fcmToken = String(body?.fcmToken || "").trim();
  const platform = String(body?.platform || "").toLowerCase();

  if (!fcmToken || !PLATFORMS.has(platform) || body?.source !== "epcom") {
    return NextResponse.json({ status: false, message: "Invalid Firebase topic request." }, { status: 400 });
  }

  const session = await getServerSession();
  if (!session?.token) {
    return NextResponse.json({ status: false, message: "Please sign in to continue." }, { status: 401 });
  }

  try {
    // EP_ORIGIN is already configured with the /api/v1 base path.
    const data = await requestAuthOrigin("/users/firebase-topics", {
      method: "POST",
      authorization: `Bearer ${session.token}`,
      body: { platform, fcmToken, source: "epcom" },
    });
    return NextResponse.json(data);
  } catch (error) {
    const status = error instanceof AuthOriginError && error.status ? error.status : 502;
    return NextResponse.json(
      error instanceof AuthOriginError && error.data
        ? error.data
        : { status: false, message: "Unable to update notification topics." },
      { status },
    );
  }
}
