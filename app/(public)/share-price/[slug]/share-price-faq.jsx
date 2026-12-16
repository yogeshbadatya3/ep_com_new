"use client";

import { useState } from "react";

export default function SharePriceFaq({ faqs = [], id }) {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  if (!faqs.length) {
    return null;
  }

  return (
    <div id={id} className="mt-3 mt-lg-4">
      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        Frequently Asked Questions
      </h2>
      <div className="accordion accordion-flush">
        {faqs.map((item, index) => (
          <div className="accordion-item" key={item.question}>
            <h3 className="accordion-header">
              <button
                type="button"
                className={`accordion-button text-body-emphasis shadow-none ${
                  openFaqIndex !== index ? "collapsed" : ""
                }`}
                onClick={() =>
                  setOpenFaqIndex((currentIndex) =>
                    currentIndex === index ? -1 : index,
                  )
                }
                aria-expanded={openFaqIndex === index}
              >
                {item.question}
              </button>
            </h3>
            {openFaqIndex === index ? (
              <div className="accordion-collapse show">
                <p className="accordion-body mb-0 text-body-secondary">
                  {item.answer}
                </p>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
