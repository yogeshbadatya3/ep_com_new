"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { noticeDismissed, selectAuthNotice } from "../../lib/store/auth-slice";

const AUTO_HIDE_MS = 3000;

export function AuthToast() {
  const dispatch = useDispatch();
  const notice = useSelector(selectAuthNotice);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => dispatch(noticeDismissed()), AUTO_HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [notice, dispatch]);

  if (!notice) return null;

  return (
    <div
      key={notice.id}
      className={`toast show position-fixed top-0 end-0 m-3 border-0 text-bg-${notice.variant}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      style={{ zIndex: 100001 }}
    >
      <div className="d-flex">
        <div className="toast-body">{notice.message}</div>
        <button
          type="button"
          className="btn-close btn-close-white me-2 m-auto"
          aria-label="Close"
          onClick={() => dispatch(noticeDismissed())}
        />
      </div>
    </div>
  );
}
