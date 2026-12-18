"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Provider as ReduxProvider, useDispatch } from "react-redux";
import { AuthToast } from "../components/auth/AuthToast";
import { LoginModal } from "../components/auth/LoginModal";
import { GoogleSignInPrompt } from "../components/auth/GoogleSignInPrompt";
import { store } from "../lib/store/store";
import { restoreSession } from "../lib/store/auth-slice";
import { isNewsListing } from "../lib/page-data/news-list.mjs";

const GOOGLE_CLIENT_ID =
  process.env.GOOGLE_CLIENT_ID ||
  "1061763308005-h36icln32ut369s7k74mur8nrqmfu471.apps.googleusercontent.com";

function RefreshOnNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const lastPathname = useRef(pathname);

  useEffect(() => {
    if (!pathname || lastPathname.current === pathname) {
      return;
    }

    lastPathname.current = pathname;
    router.refresh();
  }, [pathname, router]);

  return null;
}

function SessionRestorer() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  return null;
}

// The Google SDK inserts its own script on mount. Keep it off the initial
// market page download, but start immediately if someone opens sign-in.
function GoogleAuth({ children }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(
    () =>
      !isNewsListing(pathname) &&
      pathname !== "/prediction" &&
      pathname !== "/weekly-outlook" &&
      pathname !== "/screener" &&
      !pathname?.startsWith("/screener/") &&
      pathname !== "/fii-dii-data" &&
      !pathname?.startsWith("/share-price/"),
  );
  const modalOpen = Boolean(children);

  useEffect(() => {
    if (ready) return;
    const start = () => setReady(true);
    if (modalOpen || document.readyState === "complete") {
      start();
      return;
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, [ready, modalOpen]);

  if (!ready && !modalOpen) return null;
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      {children}
      <GoogleSignInPrompt />
    </GoogleOAuthProvider>
  );
}

export function Providers({ children }) {
  return (
    <ReduxProvider store={store}>
      <SessionRestorer />
      {/* <RefreshOnNavigation /> */}
      {children}
      <LoginModal GoogleAuth={GoogleAuth} />
      <AuthToast />
    </ReduxProvider>
  );
}
