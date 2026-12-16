"use client";

import { BootstrapPageShell } from "../../components/bootstrap-page-shell";
import { PageHeader } from "../../components/page-header";
import { getBreadcrumbs } from "../../lib/page-data";

const breadcrumbs = getBreadcrumbs("/login");

export default function LoginPage() {
  const openLoginModal = () => window.dispatchEvent(new Event("ep:open-login"));

  return (
    <main>
      <BootstrapPageShell>
        <PageHeader
          breadcrumbs={breadcrumbs}
          eyebrow="User module"
          title="Sign In / Sign Up"
          description="Sign in to access your profile, watchlists, market insights, and portfolio."
        />
        <div className="section text-center py-5">
          <div
            className="card shadow-sm border-0 rounded-4 p-4 mx-auto"
            style={{ maxWidth: "480px" }}
          >
            <h2 className="fs-4 fw-bold mb-2">Authentication Required</h2>
            <p className="text-muted small mb-4">
              Please sign in or create an account to access your watchlists,
              portfolio, and market preferences.
            </p>
            <button
              onClick={openLoginModal}
              className="btn btn-primary btn-lg rounded-3 fw-semibold text-white shadow-sm"
            >
              Open Sign In / Sign Up Modal
            </button>
          </div>
        </div>
      </BootstrapPageShell>
    </main>
  );
}
