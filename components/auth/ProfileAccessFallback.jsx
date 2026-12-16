"use client";

import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import { selectIsLoginDone } from "../../lib/store/auth-slice";
import UserProfile from "../UserProfile";
import { LoginRequiredPage } from "./LoginRequiredPage";

// A Google profile can be available before an application token is issued.
// Only the profile shell is accessible here; other account routes stay gated.
export function ProfileAccessFallback() {
  const pathname = usePathname();
  const signedIn = useSelector(selectIsLoginDone);
  if (signedIn === null) return <div className="container py-5 text-center" role="status">Loading your account...</div>;
  if (pathname === "/user/profile" && signedIn) return <UserProfile />;
  return <LoginRequiredPage />;
}
