"use client";

export function LoginRequiredPage() {
  return (
    <div className="container-fluid py-5">
      <div className="d-flex flex-column align-items-center justify-content-center text-center py-5">
        <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center mb-3 p-3">
          <i className="fa-solid fa-lock fs-4" aria-hidden="true" />
        </div>

        <h1 className="fs-3 fw-bold mb-2">Sign in to continue</h1>

        <p className="text-body-secondary mb-4">
          Please sign in to view your profile and watchlist.
        </p>

        <button type="button" className="btn btn-primary px-4" data-open-login>
          Sign in
        </button>
      </div>
    </div>
  );
}
