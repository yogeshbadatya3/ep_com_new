"use client";

import { useState } from "react";

export default function IndexFaqs({ faqs }) {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  return (
    <section className="my-4">
      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        Frequently Asked Questions
      </h2>
      <div className="accordion accordion-flush">
        {faqs.map(({ question, answer }, index) => (
          <div className="accordion-item" key={question}>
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
                {question}
              </button>
            </h3>
            {openFaqIndex === index ? (
              <div className="accordion-collapse show">
                <p className="accordion-body mb-0 text-body-secondary">
                  {answer}
                </p>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
