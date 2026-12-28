"use client";

import { useEffect, useState } from "react";

const OFFER_MESSAGES = [
  ["New Year!", "Special Offer"],
  ["Trades Now", "₹33/day", "only."],
  ["Offer valid till", "31st Jan 2027."],
];

export function FixedCallbackButton() {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMessageIndex((index) => (index + 1) % OFFER_MESSAGES.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      <div
        className="position-fixed end-0 d-md-none"
        style={{ bottom: 84, zIndex: 2000 }}
      >
        <CallbackLink message={OFFER_MESSAGES[messageIndex]} width={156} height={42} />
      </div>
      <div
        className="position-fixed bottom-0 end-0 mb-4 d-none d-md-block"
        style={{ zIndex: 2000 }}
      >
        <CallbackLink message={OFFER_MESSAGES[messageIndex]} width={172} height={44} />
      </div>
    </>
  );
}

function CallbackLink({ message, width, height }) {
  return (
    <a
      className="btn position-relative rounded-end-0 d-flex align-items-center justify-content-center p-1 shadow text-center"
      href="tel:+918000816688"
      style={{
        width,
        height,
        background: "linear-gradient(90deg, #b98a2e 0%, #17130a 15%, #17130a 85%, #b98a2e 100%)",
        border: "1px solid #d8b45c",
        color: "#fff",
      }}
    >
      <span className="d-flex flex-column w-100 lh-sm" aria-live="polite">
        <span className="small fw-semibold text-white">{message[0]}</span>
        <span className="small fw-bold" style={{ color: "#f4cf73" }}>{message[1]} <span className="text-white">{message[2]}</span></span>
      </span>
      <i
        className="fa-solid fa-square-phone position-absolute top-50 end-0 translate-middle-y me-2"
        style={{ color: "#f4cf73" }}
        aria-hidden="true"
      />
    </a>
  );
}
