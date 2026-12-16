"use client";

import Link from "next/link";
import { BootstrapPageShell } from "../bootstrap-page-shell";
import { Breadcrumbs } from "../breadcrumbs";
import { useSelector } from "react-redux";
import { selectAuth, selectIsLoginDone } from "../../lib/store/auth-slice";

const breadcrumbs = [
  { label: "Home", href: "/" },
  { label: "User", href: "/user/profile" },
  { label: "Profile", href: "/user/profile" },
];

function getDisplayName(user) {
  const name =
    user?.name ||
    user?.displayName ||
    user?.given_name ||
    user?.firstName ||
    user?.first_name ||
    "";

  if (name && name !== "undefined" && name !== "null" && !name.includes("@")) {
    return name;
  }

  return "EquityPandit User";
}

function getUserEmail(user) {
  return user?.email || "";
}

function getLoginSource(user) {
  const source = user?.source || "";

  if (source === "google") return "Google";
  if (source === "emailOtp") return "Email OTP";
  return "Account session";
}

export function ProfilePage() {
  const isLoggedIn = useSelector(selectIsLoginDone);
  const user = useSelector((state) => selectAuth(state).user);
  const displayName = getDisplayName(user);
  const email = getUserEmail(user);
  const initial = displayName.charAt(0).toUpperCase() || "U";
  const loginSource = getLoginSource(user);
  const userId = user?.id || user?.sub || user?.googleProviderId || "-";

  if (!isLoggedIn) {
    return (
      <main>
        <BootstrapPageShell>
          <Breadcrumbs breadcrumbs={breadcrumbs} />
          <section className="border rounded-3 bg-body p-4 p-md-5">
            <div className="row align-items-center g-4">
              <div className="col-lg-8">
                <p className="small text-uppercase fw-semibold text-danger mb-2">
                  Account
                </p>
                <h1 className="fs-3 fw-bold text-body-emphasis mb-2">
                  Profile
                </h1>
                <p className="text-body-secondary mb-0">
                  Sign in to view your profile, account details and saved market
                  preferences.
                </p>
              </div>
              <div className="col-lg-4 text-lg-end">
                <button
                  type="button"
                  className="btn btn-primary text-white fw-semibold rounded-3 px-4"
                  onClick={() => window.dispatchEvent(new Event("ep:open-login"))}
                >
                  Sign In
                </button>
              </div>
            </div>
          </section>
        </BootstrapPageShell>
      </main>
    );
  }

  return (
    <main>
      <BootstrapPageShell>
        <Breadcrumbs breadcrumbs={breadcrumbs} />

        <section className="border rounded-3 bg-body p-4 mb-4">
          <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-4">
            <div className="d-flex align-items-center gap-3 min-w-0">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-circle bg-warning text-dark fw-bold flex-shrink-0"
                style={{ width: 64, height: 64, fontSize: 28 }}
                aria-hidden="true"
              >
                {initial}
              </span>
              <div className="min-w-0">
                <p className="small text-uppercase fw-semibold text-danger mb-1">
                  My Profile
                </p>
                <h1 className="fs-3 fw-bold text-body-emphasis mb-1 text-truncate">
                  {displayName}
                </h1>
                <p className="text-body-secondary mb-0 text-truncate">
                  {email || "Email not available"}
                </p>
              </div>
            </div>
            <span className="badge text-bg-success align-self-start align-self-md-center">
              Signed in
            </span>
          </div>
        </section>

        <div className="row g-4">
          <section className="col-lg-8">
            <div className="border rounded-3 bg-body p-4 h-100">
              <div className="d-flex align-items-center justify-content-between gap-3 mb-4">
                <div>
                  <h2 className="fs-5 fw-bold text-body-emphasis mb-1">
                    Personal Details
                  </h2>
                  <p className="small text-body-secondary mb-0">
                    Basic information connected with your account.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm rounded-3"
                  disabled
                >
                  Edit
                </button>
              </div>

              <div className="row g-3">
                <ProfileField label="Full Name" value={displayName} />
                <ProfileField label="Email Address" value={email || "-"} />
                <ProfileField label="Mobile Number" value="-" />
                <ProfileField label="Location" value="-" />
                <ProfileField label="User ID" value={userId} />
                <ProfileField label="Login Method" value={loginSource} />
              </div>
            </div>
          </section>

          <aside className="col-lg-4">
            <div className="vstack gap-4">
              <section className="border rounded-3 bg-body p-4">
                <h2 className="fs-5 fw-bold text-body-emphasis mb-3">
                  Account Security
                </h2>
                <div className="vstack gap-3">
                  <StatusRow
                    icon="fa-shield-halved"
                    label="Secure Login"
                    value={loginSource}
                  />
                  <StatusRow
                    icon="fa-envelope-circle-check"
                    label="Email Status"
                    value={email ? "Available" : "Not available"}
                  />
                  <StatusRow icon="fa-clock" label="Session" value="Active" />
                </div>
              </section>

              <section className="border rounded-3 bg-body p-4">
                <h2 className="fs-5 fw-bold text-body-emphasis mb-3">
                  Quick Links
                </h2>
                <div className="list-group list-group-flush">
                  {/* <ProfileLink href="/user/watchlist" label="Watchlist" /> */}
                  <ProfileLink href="/user/portfolio" label="Portfolio" />
                  <ProfileLink href="/user/preferences" label="Preferences" />
                </div>
              </section>
            </div>
          </aside>
        </div>

      </BootstrapPageShell>
    </main>
  );
}

function ProfileField({ label, value }) {
  return (
    <div className="col-md-6">
      <label className="form-label small fw-semibold text-body-secondary">
        {label}
      </label>
      <div className="form-control bg-body-tertiary text-body border-secondary-subtle text-truncate">
        {value}
      </div>
    </div>
  );
}

function StatusRow({ icon, label, value }) {
  return (
    <div className="d-flex align-items-center gap-3">
      <span
        className="d-inline-flex align-items-center justify-content-center rounded-circle bg-success bg-opacity-10 text-success flex-shrink-0"
        style={{ width: 34, height: 34 }}
        aria-hidden="true"
      >
        <i className={`fa-solid ${icon}`} />
      </span>
      <div className="min-w-0">
        <div className="small text-body-secondary">{label}</div>
        <div className="fw-semibold text-body-emphasis text-truncate">
          {value}
        </div>
      </div>
    </div>
  );
}

function ProfileLink({ href, label }) {
  return (
    <Link
      href={href}
      className="list-group-item list-group-item-action d-flex align-items-center justify-content-between px-0 bg-transparent"
    >
      <span className="fw-medium">{label}</span>
      <i className="fa-solid fa-chevron-right small text-body-secondary" />
    </Link>
  );
}
