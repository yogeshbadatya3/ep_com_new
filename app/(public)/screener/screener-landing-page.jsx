"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { ScreenerSidebar } from "../../../components/common/common-sidebar";
import { StickySidebar } from "../../../components/common/sticky-sidebar";
import { HomeAdBanner } from "../../../components/home-ad-banner";
import InfoPopover from "../../../components/InfoPopover";
import { getBreadcrumbs } from "../../../lib/page-data";
import { marketMoverTabs, priceScanTabs } from "../../../lib/market-movers";
import { marketScanTabs } from "../../../lib/market-scan-pages";
import { siteUrl } from "../../../lib/routes";

const breadcrumbs = getBreadcrumbs("/screener");

// Same groups as the header's Screener menu, so both list every screener.
const screenerGroups = [
  { title: "Market Movers", tabs: marketMoverTabs },
  { title: "Circuit & Performance", tabs: marketScanTabs("movers") },
  { title: "Technical Signals", tabs: marketScanTabs("signals") },
  {
    title: "Ratings & Gaps",
    tabs: [
      ["top-fundamental-rating", "Top Fundamental"],
      ["top-technical-rating", "Top Technical"],
      ["gap-up-stocks", "Gap Up"],
      ["gap-down-stocks", "Gap Down"],
    ],
  },
  { title: "Stocks by Price", tabs: priceScanTabs },
];

// [icon, Bootstrap color, short description] for each screener tile.
const screenerTiles = {
  "top-gainers": ["fa-solid fa-arrow-trend-up", "success", "Most up today"],
  "top-losers": ["fa-solid fa-arrow-trend-down", "danger", "Most down today"],
  "52-week-high-stocks": [
    "fa-solid fa-mountain-sun",
    "success",
    "At yearly high",
  ],
  "52-week-low-stocks": ["fa-solid fa-water", "danger", "At yearly low"],
  "most-active-stocks": ["fa-solid fa-chart-line", "primary", "Highest volume"],
  "upper-circuit": ["fa-solid fa-angles-up", "success", "Hit upper limit"],
  "lower-circuit": ["fa-solid fa-angles-down", "danger", "Hit lower limit"],
  "out-performers": ["fa-solid fa-trophy", "warning", "Beating index"],
  "under-performers": ["fa-solid fa-person-falling", "danger", "Lagging index"],
  "bullish-stocks": [
    "fa-solid fa-circle-arrow-up",
    "success",
    "Positive signal",
  ],
  "bearish-stocks": [
    "fa-solid fa-circle-arrow-down",
    "danger",
    "Negative signal",
  ],
  "up-trend-stocks": ["fa-solid fa-chart-line", "success", "Rising trend"],
  "down-trend-stocks": [
    "fa-solid fa-arrow-down-wide-short",
    "danger",
    "Falling trend",
  ],
  "near-52-week-high": [
    "fa-solid fa-arrow-up-from-bracket",
    "info",
    "Near yearly high",
  ],
  "near-52-week-low": [
    "fa-solid fa-arrow-down-long",
    "info",
    "Near yearly low",
  ],
  "top-fundamental-rating": [
    "fa-solid fa-star",
    "warning",
    "Strong financials",
  ],
  "top-technical-rating": [
    "fa-solid fa-ranking-star",
    "primary",
    "Strong charts",
  ],
  "gap-up-stocks": ["fa-solid fa-turn-up", "success", "Opened higher"],
  "gap-down-stocks": ["fa-solid fa-turn-down", "danger", "Opened lower"],
  "penny-stocks-list-in-india": [
    "fa-solid fa-coins",
    "warning",
    "Very low price",
  ],
};
const priceTile = (price) => [
  price >= 100 ? "fa-solid fa-sack-dollar" : "fa-solid fa-tag",
  price >= 100 ? "info" : "primary",
  `Price under ₹${price}`,
];

const directoryGroups = screenerGroups.map(({ title, tabs }) => ({
  title,
  tiles: tabs.map(([slug, label]) => {
    const price = slug.match(/^stocks-under-(\d+)-rs$/)?.[1];
    const [icon, color, description] = price
      ? priceTile(Number(price))
      : screenerTiles[slug] || ["fa-solid fa-filter", "secondary", ""];
    return { slug, label, icon, color, description };
  }),
}));

const screenerWhy = [
  {
    title: "Market trends",
    text: "See which stocks are leading or lagging the market and where momentum is building.",
    icon: "fa-solid fa-arrow-trend-up",
    color: "primary",
  },
  {
    title: "Research shortlist",
    text: "Narrow thousands of listed shares down to a short list worth studying further.",
    icon: "fa-solid fa-filter",
    color: "info",
  },
  {
    title: "Identify risk",
    text: "Spot stocks hitting lower circuits, 52-week lows or bearish signals before acting.",
    icon: "fa-solid fa-triangle-exclamation",
    color: "warning",
  },
];

const screenerFaqs = [
  [
    "What is a stock screener?",
    "A stock screener filters listed stocks by conditions such as price change, volume, price range or technical signals, so you can quickly find stocks that match what you are looking for.",
  ],
  [
    "How often is the screener data updated?",
    "Screener lists are refreshed from market data during trading hours. Outside market hours they show the latest available session.",
  ],
  [
    "What are upper circuit and lower circuit stocks?",
    "A circuit is the maximum price move an exchange allows for a stock in one day. Upper circuit stocks have hit that daily limit on the way up; lower circuit stocks have hit it on the way down.",
  ],
  [
    "What does gap up or gap down mean?",
    "A gap up is when a stock opens noticeably higher than its previous close; a gap down is when it opens noticeably lower. Gaps often follow news or results announced outside market hours.",
  ],
  [
    "Are penny stocks and low-priced stocks safe to invest in?",
    "A low share price does not make a stock cheap or safe. Penny stocks can have low trading volume, limited disclosures and sharp price swings, so they generally carry higher risk.",
  ],
  [
    "Is a screener result a buy or sell recommendation?",
    "No. A screener only lists stocks that match a condition. Use the results as a starting point for your own research.",
  ],
];

export function ScreenerLandingPage({ description }) {
  const pageUrl = `${siteUrl}/screener`;
  const screenerItems = directoryGroups.flatMap((group) =>
    group.tiles.map((tile) => ({
      name: tile.label,
      url: `${siteUrl}/screener/${tile.slug}`,
    })),
  );
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#webpage`,
    name: "Stock Screener: NSE & BSE Stock Filters | EquityPandit",
    description,
    url: pageUrl,
    inLanguage: "en-IN",
    isPartOf: { "@id": `${siteUrl}/#website` },
    publisher: { "@id": `${siteUrl}/#organization` },
    mainEntity: {
      "@type": "ItemList",
      itemListOrder: "https://schema.org/ItemListOrderAscending",
      numberOfItems: screenerItems.length,
      itemListElement: screenerItems.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        ...item,
      })),
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.label,
        item: `${siteUrl}${crumb.href === "/" ? "" : crumb.href}`,
      })),
    },
  };
  const articleStructuredData = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${pageUrl}#article`,
    headline: "Understanding Stock Screeners",
    description:
      "Learn how stock screeners filter NSE and BSE stocks by price change, volume, price range and technical signals, and how to use the results for research.",
    url: pageUrl,
    inLanguage: "en-IN",
    mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
    author: { "@id": `${siteUrl}/#organization` },
    publisher: { "@id": `${siteUrl}/#organization` },
    articleSection: "Stock Market Research",
  };
  const faqStructuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: screenerFaqs.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: {
        "@type": "Answer",
        text: answer,
      },
    })),
  };

  return (
    <main id="main-content" className="route-main screener-landing-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c"),
        }}
      />

      <BootstrapPageShell>
        <Breadcrumbs breadcrumbs={breadcrumbs} prefetch={false} />

        <div className="row g-4 align-items-start seo-layout">
          <section className="col-xl-9" aria-labelledby="screener-title">
            <ScreenerDirectory
              groups={directoryGroups}
              why={screenerWhy}
              faqs={screenerFaqs}
            />
          </section>

          <StickySidebar as="aside" className="col-xl-3 d-none d-xl-block">
            <ScreenerSidebar />
            <div className="mt-3">
              <HomeAdBanner format="rectangle" />
            </div>
          </StickySidebar>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

// Space the sticky chip bar takes, so jumped-to sections are not hidden under it.
const SECTION_SCROLL_MARGIN = 88;
const ICON_BOX = { width: 42, height: 42 };

function sectionId(title) {
  return `screener-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function ScreenerTile({ slug, label, description, icon, color }) {
  return (
    <Link
      href={`/screener/${slug}`}
      prefetch={false}
      className="hover-reveal-parent d-flex flex-column flex-sm-row align-items-center gap-2 gap-sm-3 h-100 p-2 p-sm-3 border rounded-4 text-center text-sm-start text-decoration-none link-body-emphasis"
    >
      <span
        className={`d-inline-flex align-items-center justify-content-center flex-shrink-0 rounded-3 bg-${color}-subtle text-${color} fs-5`}
        style={ICON_BOX}
        aria-hidden="true"
      >
        <i className={`${icon} fa-fw`} />
      </span>
      <span className="flex-grow-1 w-100" style={{ minWidth: 0 }}>
        <span className="d-block small fw-semibold lh-sm">{label}</span>
        <span className="d-none d-sm-block small text-body-secondary text-truncate mt-1">
          {description}
        </span>
      </span>
      <i
        className="hover-reveal fa-solid fa-chevron-right d-none d-sm-inline-block flex-shrink-0 small text-body-secondary"
        aria-hidden="true"
      />
    </Link>
  );
}

function ScreenerDirectory({ groups, why, faqs }) {
  const [activeId, setActiveId] = useState(sectionId(groups[0].title));
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [areFaqsOpen, setAreFaqsOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [openAboutSection, setOpenAboutSection] = useState(-1);
  const categoryNavRef = useRef(null);
  const activeCategoryRef = useRef(null);

  useEffect(() => {
    const nav = categoryNavRef.current;
    const activeTab = activeCategoryRef.current;
    if (!nav || !activeTab) return;

    const tabCenter =
      activeTab.getBoundingClientRect().left -
      nav.getBoundingClientRect().left +
      nav.scrollLeft +
      activeTab.offsetWidth / 2;
    nav.scrollTo({
      left: tabCenter - nav.clientWidth / 2,
      behavior: "smooth",
    });
  }, [activeId]);

  // Highlight the chip of the section currently at the top of the screen.
  useEffect(() => {
    const onScroll = () => {
      let current = sectionId(groups[0].title);
      groups.forEach(({ title }) => {
        const element = document.getElementById(sectionId(title));
        if (element && element.getBoundingClientRect().top < 140) {
          current = sectionId(title);
        }
      });
      setActiveId(current);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [groups]);

  return (
    <>
      <div className="mb-3">
        <div className="d-flex align-items-center gap-1">
          <h1
            id="screener-title"
            className="fs-3 fw-bold lh-sm mb-1 text-body-emphasis"
          >
            Stock Screener
          </h1>
          <InfoPopover description="Browse stocks that match common market conditions, including price moves, volume, circuits, ratings and technical signals. Screener results are for research only and are not a buy or sell recommendation." />
        </div>
        <p className="text-body-secondary mb-0">
          Discover better stock opportunities with smart NSE & BSE filters.
          Explore market movers, technical signals, top-rated stocks and
          price-based opportunities all in one place.
        </p>
      </div>

      <HomeAdBanner format="leaderboard" />

      <nav
        ref={categoryNavRef}
        className="nav flex-nowrap sticky-top bg-body gap-2 gap-md-3 border-bottom w-100 overflow-x-auto mb-4"
        role="tablist"
        aria-label="Screener categories"
      >
        {groups.map(({ title, tiles }) => {
          const id = sectionId(title);
          const isActive = activeId === id;

          return (
            <a
              key={id}
              ref={isActive ? activeCategoryRef : null}
              href={`#${id}`}
              role="tab"
              aria-selected={isActive}
              className={`nav-link d-inline-flex align-items-center flex-shrink-0 text-center text-nowrap rounded-0 border-top-0 border-start-0 border-end-0 px-0 py-2 fs-6 bg-transparent ${
                isActive
                  ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
                  : "text-body-emphasis fw-normal"
              }`}
              aria-current={isActive ? "true" : undefined}
            >
              {title}
              <span className="ms-1 badge rounded-pill bg-body-secondary text-body-secondary">
                {tiles.length}
              </span>
            </a>
          );
        })}
      </nav>

      {groups.map(({ title, tiles }) => (
        <section
          key={title}
          id={sectionId(title)}
          className="mb-4 mb-md-5"
          style={{ scrollMarginTop: SECTION_SCROLL_MARGIN }}
          aria-labelledby={`${sectionId(title)}-heading`}
        >
          <div className="d-flex align-items-center gap-2 mb-3">
            <h2
              id={`${sectionId(title)}-heading`}
              className="fs-5 fw-bold mb-0 text-body-emphasis"
            >
              {title}
            </h2>
            <span className="badge rounded-pill-secondary text-body-secondary">
              {tiles.length}
            </span>
          </div>
          <div className="row row-cols-3 row-cols-sm-2 row-cols-md-3 row-cols-xxl-4 g-3">
            {tiles.map((tile) => (
              <div className="col" key={tile.slug}>
                <ScreenerTile {...tile} />
              </div>
            ))}
          </div>
        </section>
      ))}

      <HomeAdBanner format="wide" />

      <section
        className="mt-4 mb-4 d-none d-md-block"
        aria-labelledby="screener-about-heading"
      >
        <h2
          id="screener-about-heading"
          className="fs-4 fw-bold mb-3 text-body-emphasis"
        >
          Understanding Stock Screeners
        </h2>
        <p className="text-body-secondary mb-0">
          A stock screener filters NSE and BSE listed stocks by conditions such
          as price change, volume, price range or technical signals, so you can
          quickly find stocks that match what you are looking for instead of
          checking each one.
        </p>
        <div className="row row-cols-1 row-cols-md-3 g-3 mt-1">
          {why.map(({ title, text, icon, color }) => (
            <div className="col" key={title}>
              <div className="h-100 p-3 rounded-4-tertiary border">
                <span
                  className={`d-inline-flex align-items-center justify-content-center rounded-3 bg-${color}-subtle text-${color} mb-3`}
                  style={{ width: 38, height: 38 }}
                  aria-hidden="true"
                >
                  <i className={`${icon} fa-fw`} />
                </span>
                <h3 className="fs-6 fw-bold mb-1 text-body-emphasis">
                  {title}
                </h3>
                <p className="small text-body-secondary mb-0">{text}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="alert alert-warning d-flex align-items-start gap-2 small border-0 rounded-3 mt-3 mb-0 py-2">
          <i className="fa-solid fa-circle-info mt-1" aria-hidden="true" />
          Screener results are for research only and are not a buy or sell
          recommendation.
        </div>
      </section>

      <section
        className="mt-4 mb-3 d-md-none"
        aria-label="About stock screeners"
      >
        <div className="accordion accordion-flush">
          <div className="accordion-item">
            <h2 className="accordion-header">
              <button
                className={`accordion-button fw-bold ${isAboutOpen ? "" : "collapsed"}`}
                type="button"
                aria-expanded={isAboutOpen}
                aria-controls="screener-mobile-about"
                onClick={() => setIsAboutOpen((current) => !current)}
              >
                About Stock Screeners
              </button>
            </h2>
            <div
              id="screener-mobile-about"
              className={`accordion-collapse collapse ${isAboutOpen ? "show" : ""}`}
            >
              <div className="accordion-body pt-0">
                <div className="accordion accordion-flush">
                  <div className="accordion-item">
                    <h3 className="accordion-header">
                      <button
                        type="button"
                        className={`accordion-button fw-semibold ${openAboutSection !== 0 ? "collapsed" : ""}`}
                        aria-expanded={openAboutSection === 0}
                        aria-controls="screener-mobile-about-intro"
                        onClick={() =>
                          setOpenAboutSection((current) =>
                            current === 0 ? -1 : 0,
                          )
                        }
                      >
                        Understanding Stock Screeners
                      </button>
                    </h3>
                    {openAboutSection === 0 ? (
                      <div
                        id="screener-mobile-about-intro"
                        className="accordion-collapse show"
                      >
                        <p className="accordion-body mb-0 text-body-secondary">
                          A stock screener filters NSE and BSE listed stocks by
                          conditions such as price change, volume, price range
                          or technical signals, so you can quickly find stocks
                          that match what you are looking for instead of
                          checking each one.
                        </p>
                      </div>
                    ) : null}
                  </div>
                  {why.map(({ title, text }, index) => {
                    const sectionIndex = index + 1;
                    const panelId = `screener-mobile-about-section-${index}`;
                    return (
                      <div className="accordion-item" key={title}>
                        <h3 className="accordion-header">
                          <button
                            type="button"
                            className={`accordion-button fw-semibold ${openAboutSection !== sectionIndex ? "collapsed" : ""}`}
                            aria-expanded={openAboutSection === sectionIndex}
                            aria-controls={panelId}
                            onClick={() =>
                              setOpenAboutSection((current) =>
                                current === sectionIndex ? -1 : sectionIndex,
                              )
                            }
                          >
                            {title}
                          </button>
                        </h3>
                        {openAboutSection === sectionIndex ? (
                          <div id={panelId} className="accordion-collapse show">
                            <p className="accordion-body mb-0 text-body-secondary">
                              {text}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                <div className="alert alert-warning d-flex align-items-start gap-2 small border-0 rounded-3 mt-3 mb-0 py-2">
                  <i
                    className="fa-solid fa-circle-info mt-1"
                    aria-hidden="true"
                  />
                  Screener results are for research only and are not a buy or
                  sell recommendation.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="seo-faq mt-4 d-none d-md-block">
        <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
          Frequently Asked Questions
        </h2>
        <div className="accordion accordion-flush">
          {faqs.map(([question, answer], index) => (
            <div className="accordion-item" key={question}>
              <h3 className="accordion-header">
                <button
                  type="button"
                  className={`accordion-button text-body-emphasis shadow-none ${
                    openFaqIndex !== index ? "collapsed" : ""
                  }`}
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
          ))}
        </div>
      </section>

      <section className="seo-faq mt-3 d-md-none">
        <div className="accordion accordion-flush">
          <div className="accordion-item">
            <h2 className="accordion-header">
              <button
                className={`accordion-button fw-bold ${areFaqsOpen ? "" : "collapsed"}`}
                type="button"
                aria-expanded={areFaqsOpen}
                aria-controls="screener-mobile-faqs"
                onClick={() => setAreFaqsOpen((current) => !current)}
              >
                Frequently Asked Questions
              </button>
            </h2>
            <div
              id="screener-mobile-faqs"
              className={`accordion-collapse collapse ${areFaqsOpen ? "show" : ""}`}
            >
              <div className="accordion-body pt-0">
                <div className="accordion accordion-flush">
                  {faqs.map(([question, answer], index) => (
                    <div className="accordion-item" key={question}>
                      <h3 className="accordion-header">
                        <button
                          type="button"
                          className={`accordion-button text-body-emphasis shadow-none ${
                            openFaqIndex !== index ? "collapsed" : ""
                          }`}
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
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
