"use client";

import { useMemo, useState } from "react";
import { HomeSectionImage, useHomeSectionImages } from "./home-section-images";

// Issues live in /public/ismj. Newest first.
const stockMarketJournals = [
  {
    id: "october-2026",
    title: "Stock Market Journal – October 2026",
    image: "/images/home/oct-1.webp",
    alt: "Indian Stock Market Journal, October 2026 issue",
    published: "Oct 2026",
    downloadUrl: "/ismj/october-2026.pdf",
  },
  {
    id: "july-2026",
    title: "Stock Market Journal – July 2026",
    image: "/images/home/july-1.webp",
    alt: "Indian Stock Market Journal, July 2026 issue",
    published: "Jul 2026",
    downloadUrl: "/ismj/july-2026.pdf",
  },
  {
    id: "june-2026",
    title: "Stock Market Journal – June 2026",
    image: "/images/home/june-1.webp",
    alt: "Indian Stock Market Journal, June 2026 issue",
    published: "Jun 2026",
    downloadUrl: "/ismj/june-2026.pdf",
  },
  {
    id: "april-2026",
    title: "Stock Market Journal – April 2026",
    image: "/images/home/april-1.webp",
    alt: "Indian Stock Market Journal, April 2026 issue",
    published: "Apr 2026",
    downloadUrl: "/ismj/april-2026.pdf",
  },
  {
    id: "march-2026",
    title: "Stock Market Journal – March 2026",
    image: "/images/home/march-1.webp",
    alt: "Indian Stock Market Journal, March 2026 issue",
    published: "Mar 2026",
    downloadUrl: "/ismj/march2026.pdf",
  },
  {
    id: "jan-2026",
    title: "Yearbook 2026",
    image: "/images/home/jan-1.webp",
    alt: "EquityPandit Yearbook 2026, January 2026 special edition",
    published: "Jan 2026",
    downloadUrl: "/ismj/jan-2026.pdf",
  },
];

export default function StockMarketJournal() {
  const [journalRef, showCovers] = useHomeSectionImages();
  const [journalPageIndex, setJournalPageIndex] = useState(0);
  const journalPageSize = 6;
  const journalTotalPages = Math.max(
    1,
    Math.ceil(stockMarketJournals.length / journalPageSize),
  );
  const visibleJournals = useMemo(
    () =>
      stockMarketJournals.slice(
        journalPageIndex * journalPageSize,
        journalPageIndex * journalPageSize + journalPageSize,
      ),
    [journalPageIndex],
  );

  const goPrevJournal = () => {
    setJournalPageIndex((current) => Math.max(0, current - 1));
  };

  const goNextJournal = () => {
    setJournalPageIndex((current) =>
      Math.min(journalTotalPages - 1, current + 1),
    );
  };

  return (
    <section ref={journalRef} className="bg-secondary bg-opacity-10 rounded-3">
      {/* Same side padding as the page shell, so content lines up with it */}
      <div
        className="container-fluid px-2 px-xl-4 py-3 py-md-4"
        // style={{
        //   background:
        //     "linear-gradient(135deg, var(--bs-success-bg-subtle) 0%, var(--bs-body-bg) 48%, var(--bs-success-bg-subtle) 100%)",
        //   borderColor: "var(--bs-border-color)",
        // }}
      >
        <div className="d-flex align-items-end justify-content-between mb-3">
          <div>
            <div className="d-inline-flex align-items-center gap-2">
              <h2 className="fs-4 fw-bold mb-0 text-body-emphasis">
                Stock Market Journal
              </h2>

              <i
                className="fa-solid fa-chevron-right text-muted"
                aria-hidden="true"
              />
            </div>

            <p className="small text-body-secondary mb-0 mt-1">
              Insights, ideas and analysis for every market move.
            </p>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-none d-md-flex align-items-center justify-content-center"
              onClick={goPrevJournal}
              disabled={journalPageIndex === 0}
              aria-label="Previous journals"
            >
              <i className="fa-solid fa-chevron-left small" />
            </button>

            <button
              type="button"
              className="btn btn-outline-primary btn-sm d-none d-md-flex align-items-center justify-content-center"
              onClick={goNextJournal}
              disabled={journalPageIndex >= journalTotalPages - 1}
              aria-label="Next journals"
            >
              <i className="fa-solid fa-chevron-right small" />
            </button>
          </div>
        </div>

        <div
          className="row flex-nowrap overflow-x-auto g-3 d-md-none pb-2"
          style={{
            WebkitOverflowScrolling: "touch",
          }}
        >
          {stockMarketJournals.map((journal) => (
            <article
              key={journal.id}
              className="journal-card col-11 flex-shrink-0 border rounded-2 p-2 bg-body"
            >
              <div className="d-flex align-items-center gap-3">
                <div
                  className="position-relative flex-shrink-0 overflow-hidden rounded-2 shadow-sm bg-body-secondary"
                  style={{
                    width: 96,
                    height: 96,
                  }}
                >
                  <HomeSectionImage
                    nearby={showCovers}
                    src={journal.image}
                    alt={journal.alt}
                    className="object-fit-contain"
                    fill
                    sizes="96px"
                  />

                  <a
                    href={journal.downloadUrl}
                    download
                    className="position-absolute top-0 end-0 d-flex align-items-center justify-content-center bg-body text-success rounded-circle shadow-sm m-1"
                    style={{
                      width: 28,
                      height: 28,
                    }}
                    aria-label={`Download ${journal.title}`}
                    title="Download journal"
                  >
                    <i
                      className="fa-solid fa-download small"
                      aria-hidden="true"
                    />
                  </a>
                </div>

                <div>
                  <div className="fw-semibold lh-sm text-body-emphasis">
                    {journal.title}
                  </div>

                  <div className="d-flex align-items-center gap-2 text-body-secondary small mt-2">
                    <i className="fa-regular fa-calendar" aria-hidden="true" />
                    {journal.published}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="row row-cols-2 row-cols-sm-3 row-cols-lg-6 g-3 d-none d-md-flex">
          {visibleJournals.map((journal) => (
            <article key={journal.id} className="journal-card col">
              <div
                className="position-relative rounded-2 overflow-hidden bg-body-secondary"
                style={{ aspectRatio: "3 / 4" }}
              >
                <HomeSectionImage
                  nearby={showCovers}
                  src={journal.image}
                  alt={journal.alt}
                  className="object-fit-contain rounded-2 shadow-sm"
                  fill
                  sizes="(max-width: 991px) 33vw, 180px"
                />

                <a
                  href={journal.downloadUrl}
                  download
                  className="position-absolute top-0 end-0 d-flex align-items-center justify-content-center bg-body text-success rounded-circle shadow-sm m-1"
                  style={{
                    width: 32,
                    height: 32,
                  }}
                  aria-label={`Download ${journal.title}`}
                  title="Download journal"
                >
                  <i className="fa-solid fa-download" aria-hidden="true" />
                </a>
              </div>

              <div className="mt-3">
                <div className="fw-semibold lh-sm text-body-emphasis small">
                  {journal.title}
                </div>

                <div className="d-flex align-items-center justify-content-between gap-2 text-body-secondary small mt-2">
                  <span className="d-inline-flex align-items-center gap-2">
                    <i className="fa-regular fa-calendar" aria-hidden="true" />
                    {journal.published}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
