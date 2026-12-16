"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Provider as ReduxProvider, useDispatch } from "react-redux";
import { AuthToast } from "../components/auth/AuthToast";
import { LoginModal } from "../components/auth/LoginModal";
import { GoogleSignInPrompt } from "../components/auth/GoogleSignInPrompt";
import { store } from "../lib/store/store";
import { restoreSession } from "../lib/store/auth-slice";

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

export function Providers({ children }) {
  return (
    <ReduxProvider store={store}>
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <SessionRestorer />
        {/* <RefreshOnNavigation /> */}
        {children}
        <LoginModal />
        <GoogleSignInPrompt />
        <AuthToast />
      </GoogleOAuthProvider>
    </ReduxProvider>
  );
}
