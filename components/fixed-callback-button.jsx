"use client";

import { useEffect, useState } from "react";
import { IdtLink } from "./idt-link";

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
        className="position-fixed top-50 end-0 translate-middle-y d-md-none"
        style={{ zIndex: 2000 }}
      >
        <CallbackLink message={OFFER_MESSAGES[messageIndex]} width={146} height={64} />
      </div>
      <div
        className="position-fixed top-50 end-0 translate-middle-y d-none d-md-block"
        style={{ zIndex: 2000 }}
      >
        <CallbackLink message={OFFER_MESSAGES[messageIndex]} width={146} height={54} />
      </div>
    </>
  );
}

function CallbackLink({ message, width, height }) {
  return (
    <IdtLink
      className="btn position-relative rounded-start-2 rounded-end-0 d-flex flex-row align-items-center justify-content-center p-1 shadow text-center"
      type="btn"
      target="_blank"
      rel="noopener noreferrer"
      style={{
        width,
        height,
        background: "#050505",
        border: "1px solid #9b7424",
        color: "#fff",
      }}
    >
      {/* <span className="offer-hanger offer-hanger-left" aria-hidden="true" />
      <span className="offer-hanger offer-hanger-right" aria-hidden="true" /> */}
      <span className="offer-corner-lights" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </span>
      <i className="fa-solid fa-gift offer-gift-icon me-2" aria-hidden="true" />
      <span className="d-flex flex-column lh-sm text-center" aria-live="polite">
        <span className="small fw-semibold text-white">{message[0]}</span>
        {message[0] === "Trades Now" ? (
          <span className="small">
            <span className="fw-bolder offer-gold-text">{message[1]}</span>{" "}
            <span className="fw-semibold text-white">{message[2]}</span>
          </span>
        ) : (
          <span className="small fw-semibold text-white">{message[1]} {message[2]}</span>
        )}
      </span>
    </IdtLink>
  );
}
