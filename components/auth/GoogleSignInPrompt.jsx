"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GoogleLogin, useGoogleOneTapLogin } from "@react-oauth/google";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { completeLogin, selectIsLoginDone } from "../../lib/store/auth-slice";
import {
  isGoogleSignInAvailable,
  signInWithGoogleCredential,
} from "./LoginModal";

// Remembers that the visitor closed our fallback card. Google's own prompt is
// not tracked here: Chrome already blocks it for a while after a close.
const DISMISSED_KEY = "ep-google-card-dismissed";

// Skip reasons after which the fallback card is not shown: the visitor closed
// Google's prompt (X / outside click). With FedCM, Chrome hides the reason and
// reports "unknown_reason" for a close as well, so it is treated the same way.
const CLOSED_SKIP_REASONS = new Set(["user_cancel", "tap_outside", "unknown_reason"]);

function readDismissed() {
  try {
    return Boolean(localStorage.getItem(DISMISSED_KEY));
  } catch {
    return false;
  }
}

function writeDismissed(isDismissed) {
  try {
    if (isDismissed) localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    else localStorage.removeItem(DISMISSED_KEY);
  } catch {
    // Storage can be blocked; the prompt then just behaves per page load.
  }
}

// Sign-in prompt for signed-out visitors. It first shows Google One Tap
// ("Continue as ...") through Chrome's FedCM; sign-in happens only when the
// visitor clicks it (no auto_select). Closing it leaves nothing on screen, and
// Chrome then holds the prompt back for a while (2 hours, 1 day, ...). If
// Google skips the prompt for another reason, a "Continue with Google" card is
// shown instead; once closed, the card stays hidden until the next sign-in.
export function GoogleSignInPrompt() {
  const dispatch = useDispatch();
  const router = useRouter();
  // null while the session is still being restored, so signed-in users never
  // see a prompt flash on page load.
  const isLoginDone = useSelector(selectIsLoginDone);
  const isLoginDoneRef = useRef(isLoginDone);
  isLoginDoneRef.current = isLoginDone;
  // Both null until checked on the client.
  const [isDismissed, setIsDismissed] = useState(null);
  const [isAvailable, setIsAvailable] = useState(null);
  const [showFallback, setShowFallback] = useState(false);
  const [error, setError] = useState("");
  const cardRef = useRef(null);

  const dismiss = useCallback(() => {
    writeDismissed(true);
    setIsDismissed(true);
    setShowFallback(false);
  }, []);

  useEffect(() => {
    setIsDismissed(readDismissed());
    setIsAvailable(isGoogleSignInAvailable());
  }, []);

  // A sign-in (from here or the login modal) clears the card dismissal.
  useEffect(() => {
    if (isLoginDone) {
      writeDismissed(false);
      setIsDismissed(false);
      setShowFallback(false);
      setError("");
    }
  }, [isLoginDone]);

  const handleSuccess = useCallback(
    async (credentialResponse) => {
      setError("");
      try {
        dispatch(
          completeLogin(
            await signInWithGoogleCredential(credentialResponse?.credential),
          ),
        );
        router.refresh();
      } catch (caughtError) {
        setError(caughtError.message || "Google sign-in was not completed.");
        setShowFallback(true);
      }
    },
    [dispatch, router],
  );

  useGoogleOneTapLogin({
    disabled: isLoginDone !== false || isAvailable !== true,
    use_fedcm_for_prompt: true,
    onSuccess: handleSuccess,
    promptMomentNotification: (notification) => {
      if (
        isLoginDoneRef.current !== false ||
        notification?.getMomentType?.() !== "skipped"
      ) {
        return;
      }

      const reason = notification?.getSkippedReason?.();
      if (reason === "credential_returned" || CLOSED_SKIP_REASONS.has(reason)) {
        return;
      }
      setShowFallback(true);
    },
  });

  const isCardVisible =
    isLoginDone === false &&
    isDismissed === false &&
    isAvailable === true &&
    showFallback;

  // Clicking outside the card closes it, like Google's own prompt.
  useEffect(() => {
    if (!isCardVisible) return;

    const handlePointerDown = (event) => {
      if (!cardRef.current?.contains(event.target)) dismiss();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isCardVisible, dismiss]);

  if (!isCardVisible) {
    return null;
  }

  return (
    <div
      ref={cardRef}
      className="position-fixed top-0 end-0 m-3 bg-body text-body border rounded-3 shadow-lg p-3"
      style={{ zIndex: 1300, width: 330, maxWidth: "calc(100vw - 2rem)" }}
      role="dialog"
      aria-labelledby="google-prompt-title"
    >
      <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
        <div>
          <p
            id="google-prompt-title"
            className="fw-semibold mb-0 text-body-emphasis"
          >
            Sign in to EquityPandit
          </p>
          <p className="small text-body-secondary mb-0">
            Use your Google account to continue.
          </p>
        </div>
        <button
          type="button"
          className="btn-close shadow-none flex-shrink-0"
          onClick={dismiss}
          aria-label="Close"
        />
      </div>

      {error ? (
        <div className="alert alert-danger py-2 px-3 small mb-2" role="alert">
          {error}
        </div>
      ) : null}

      <div className="d-flex justify-content-center">
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => setError("Google sign-in was not completed.")}
          type="standard"
          theme="outline"
          text="continue_with"
          shape="rectangular"
          size="large"
          logo_alignment="left"
          width="270"
        />
      </div>
    </div>
  );
}
