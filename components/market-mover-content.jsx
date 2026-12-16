"use client";

import { useState } from "react";

export function MarketMoverContent({ content }) {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [openMobileSection, setOpenMobileSection] = useState(-1);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [areFaqsOpen, setAreFaqsOpen] = useState(false);

  if (!content) return null;
  const sections = Array.isArray(content.sections) ? content.sections : [];
  const faqs = Array.isArray(content.faqs) ? content.faqs : [];

  const introSection = (
    <section>
      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">{content.title}</h2>
      <p className="text-body-secondary">{content.intro}</p>
    </section>
  );
  const detailSections = sections.map((section) => {
    const currentSection = section || {};
    const items = Array.isArray(currentSection.items)
      ? currentSection.items
      : [];
    const heading = currentSection.heading || "";

    return (
      <section className="mt-4" key={heading}>
        <h3 className="h5 fw-bold text-body-emphasis">{heading}</h3>
        {currentSection.body ? (
          <p className="text-body-secondary mb-0">{currentSection.body}</p>
        ) : null}
        {items.length > 0 && heading.startsWith("Why") ? (
          <div className="market-mover-why-list mt-3">
            {items.map((item) => {
              const [label, description] = Array.isArray(item)
                ? item
                : [String(item || ""), ""];

              return (
                <div className="market-mover-why-item" key={label}>
                  <span className="market-mover-why-icon" aria-hidden="true">
                    <i className={`fa-solid ${getWhyItemIcon(label)}`} />
                  </span>
                  <div>
                    <h4 className="h6 fw-bold mb-1 text-body-emphasis">
                      {label}
                    </h4>
                    <p className="text-body-secondary mb-0">{description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : items.length > 0 ? (
          <dl className="mt-3 mb-0">
            {items.map((item) => {
              const [label, description] = Array.isArray(item)
                ? item
                : [String(item || ""), ""];

              return (
                <div className="mb-3" key={label}>
                  <dt className="mb-1 text-body-emphasis">{label}</dt>
                  <dd className="text-body mb-0">{description}</dd>
                </div>
              );
            })}
          </dl>
        ) : null}
      </section>
    );
  });

  return (
    <article className="mt-4">
      <div className="d-none d-md-block">
        {introSection}
        {detailSections}
      </div>
      <div className="d-md-none">
        <div className="accordion accordion-flush">
          <div className="accordion-item">
            <h2 className="accordion-header">
              <button
                className={`accordion-button fw-bold ${!isAboutOpen ? "collapsed" : ""}`}
                type="button"
                aria-expanded={isAboutOpen}
                aria-controls="market-mover-about"
                onClick={() => setIsAboutOpen((current) => !current)}
              >
                {content.title.replace(/^Understanding\s+/i, "About ")}
              </button>
            </h2>
            <div
              id="market-mover-about"
              className={`accordion-collapse collapse ${isAboutOpen ? "show" : ""}`}
            >
              <div className="accordion-body pt-0">
                <div className="accordion accordion-flush">
                  <div className="accordion-item">
                    <h3 className="accordion-header">
                      <button
                        className={`accordion-button fw-bold ${openMobileSection !== 0 ? "collapsed" : ""}`}
                        type="button"
                        aria-expanded={openMobileSection === 0}
                        aria-controls="market-mover-intro"
                        onClick={() =>
                          setOpenMobileSection((current) =>
                            current === 0 ? -1 : 0,
                          )
                        }
                      >
                        {content.title}
                      </button>
                    </h3>
                    <div
                      id="market-mover-intro"
                      className={`accordion-collapse collapse ${openMobileSection === 0 ? "show" : ""}`}
                    >
                      <div className="accordion-body pt-0 text-body-secondary">
                        {content.intro}
                      </div>
                    </div>
                  </div>
                  {sections.map((section, index) => {
                    const heading = section?.heading || `Section ${index + 1}`;
                    const panelId = `market-mover-section-${index}`;
                    return (
                      <div className="accordion-item" key={heading}>
                        <h2 className="accordion-header">
                          <button
                            className={`accordion-button fw-bold ${openMobileSection !== index + 1 ? "collapsed" : ""}`}
                            type="button"
                            aria-expanded={openMobileSection === index + 1}
                            aria-controls={panelId}
                            onClick={() =>
                              setOpenMobileSection((current) =>
                                current === index + 1 ? -1 : index + 1,
                              )
                            }
                          >
                            {heading}
                          </button>
                        </h2>
                        <div
                          id={panelId}
                          className={`accordion-collapse collapse ${openMobileSection === index + 1 ? "show" : ""}`}
                        >
                          <div className="accordion-body pt-0">
                            {detailSections[index]}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="seo-faq mt-4 d-none d-md-block">
        <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
          Frequently Asked Questions
        </h2>
        <div className="accordion accordion-flush">
          {faqs.map((faq, index) => {
            const [question, answer] = Array.isArray(faq)
              ? faq
              : [String(faq || ""), ""];

            return (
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
            );
          })}
        </div>
      </section>
      <section className="seo-faq mt-3 d-md-none">
        <div className="accordion accordion-flush">
          <div className="accordion-item">
            <h2 className="accordion-header">
              <button
                className={`accordion-button fw-bold ${!areFaqsOpen ? "collapsed" : ""}`}
                type="button"
                aria-expanded={areFaqsOpen}
                aria-controls="market-mover-faqs"
                onClick={() => setAreFaqsOpen((current) => !current)}
              >
                Frequently Asked Questions
              </button>
            </h2>
            <div
              id="market-mover-faqs"
              className={`accordion-collapse collapse ${areFaqsOpen ? "show" : ""}`}
            >
              <div className="accordion-body pt-0">
                <div className="accordion accordion-flush">
                  {faqs.map((faq, index) => {
                    const [question, answer] = Array.isArray(faq)
                      ? faq
                      : [String(faq || ""), ""];
                    return (
                      <div className="accordion-item" key={question}>
                        <h3 className="accordion-header">
                          <button
                            type="button"
                            className={`accordion-button text-body-emphasis shadow-none ${openFaqIndex !== index ? "collapsed" : ""}`}
                            onClick={() =>
                              setOpenFaqIndex((current) =>
                                current === index ? -1 : index,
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
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </article>
  );
}

function getWhyItemIcon(label) {
  const value = label.toLowerCase();

  if (value.includes("risk")) return "fa-triangle-exclamation";
  if (value.includes("liquidity")) return "fa-droplet";
  if (value.includes("research") || value.includes("value")) {
    return "fa-magnifying-glass-chart";
  }
  if (value.includes("growth")) return "fa-seedling";
  if (
    value.includes("market") ||
    value.includes("trend") ||
    value.includes("sentiment")
  ) {
    return "fa-chart-line";
  }
  if (
    value.includes("price") ||
    value.includes("trading") ||
    value.includes("opportunities")
  ) {
    return "fa-arrow-trend-up";
  }

  return "fa-circle-check";
}
