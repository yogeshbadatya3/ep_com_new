"use client";

import { useEffect, useState } from "react";
import { sendContactRequest } from "./actions";

export function ContactForm() {
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!result?.ok) return;

    const timer = setTimeout(() => setResult(null), 3000);
    return () => clearTimeout(timer);
  }, [result]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (sending || result?.loginRequired || !description.trim()) return;

    setSending(true);
    setResult(null);
    try {
      const response = await sendContactRequest(description);
      setResult(response);
      if (response.ok) setDescription("");
    } catch {
      setResult({ ok: false, message: "Could not connect to the website. Check your connection and try again." });
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="description" className="form-label text-body-emphasis">
        Description <span className="text-danger">*</span>
      </label>
      <textarea
        id="description"
        name="description"
        rows={5}
        className="form-control mb-3"
        placeholder="Type your message here"
        required
        readOnly={sending || result?.loginRequired}
        value={description}
        onChange={(event) => {
          setDescription(event.target.value);
          setResult(null);
        }}
      />
      {result?.loginRequired ? (
        <button type="button" className="btn btn-primary w-100" data-open-login>
          Sign in
        </button>
      ) : (
        <button
          type="submit"
          className="btn btn-primary w-100"
          disabled={sending || !description.trim()}
        >
          {sending ? "Sending…" : "Send"}
        </button>
      )}
      {result && (
        <p
          role={result.ok ? "status" : "alert"}
          className={`mt-2 mb-0 ${result.ok ? "text-success" : "text-danger"}`}
        >
          {result.message}
        </p>
      )}
    </form>
  );
}
