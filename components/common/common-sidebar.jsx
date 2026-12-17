"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CommonAside } from "./common-aside";

export const defaultSidebarGroups = [
  {
    title: "Index Composition",
    links: [
      ["Nifty 50 Companies", "/indices/nifty-50"],
      ["Bank Nifty Companies", "/indices/nifty-bank"],
      ["Sensex Companies", "/indices/bse-sensex"],
    ],
  },

  {
    title: "Market Today",
    links: [
      ["FII / DII", "/fii-dii-data"],
      ["Today", "/market-today"],
      ["Sensex", "/share-price/today/sensex"],
      ["Nifty", "/share-price/today/nifty"],
      ["GIFT", "/giftnifty"],
      ["SGX", "/sgxnifty"],
    ],
  },

  {
    title: "News",
    links: [
      ["India", "/news/india"],
      ["World", "/news/world"],
      ["Business", "/news/business"],
      ["Economy", "/news/economy"],
      ["Tech", "/news/technology"],
      ["Startup", "/news/startups"],
    ],
  },

  {
    title: "Download Historical Data",
    links: [
      ["Tata Motors Historical Data", "/historical-data/tata-motors"],
      ["Reliance Historical Data", "/historical-data/reliance-industries"],
      ["SBI Historical Data", "/historical-data/state-bank-of-india"],
    ],
  },

  {
    title: "Screener",
    links: [
      ["Penny Stocks", "/screener/penny-stocks-list-in-india"],
      ["Stocks Below 10Rs", "/screener/stocks-under-10-rs"],
      ["Stocks Below 20Rs", "/screener/stocks-under-20-rs"],
      ["Stocks Below 40Rs", "/screener/stocks-under-40-rs"],
      ["Stocks Below 50Rs", "/screener/stocks-under-50-rs"],
      ["Stocks Below 100Rs", "/screener/stocks-under-100-rs"],
      ["Stocks Below 500Rs", "/screener/stocks-under-500-rs"],
      ["Stocks Below 1000Rs", "/screener/stocks-under-1000-rs"],
    ],
  },
];

const ipoSidebarGroups = [
  {
    title: "IPO",
    links: [
      ["IPOs News", "/ipo"],
      ["Open IPOs", "/ipo/open"],
      ["Upcoming IPOs", "/ipo/upcoming"],
      ["Closed IPOs", "/ipo/closed"],
    ],
  },
];

const defaultIndexCompositionRows = [
  {
    label: "NIFTY 50 Companies",
    href: "/indices/nifty-50",
  },
  {
    label: "SENSEX Companies",
    href: "/indices/bse-sensex",
  },
  {
    label: "NIFTY BANK Companies",
    href: "/indices/nifty-bank",
  },
];

const defaultMarketTodayIcons = {
  "FII / DII": "fa-solid fa-chart-column",
  Today: "fa-regular fa-calendar-days",
  Sensex: "fa-solid fa-briefcase",
  Nifty: "fa-solid fa-landmark",
  "Bank Nifty": "fa-solid fa-building-columns",
  GIFT: "fa-solid fa-gift",
  SGX: "fa-solid fa-arrow-trend-up",
  Screener: "fa-solid fa-magnifying-glass-chart",
  "Market Prediction": "fa-solid fa-bullseye",
  "Market Today": "fa-regular fa-calendar-days",
};

const defaultNewsIcons = {
  India: "fa-regular fa-flag",
  World: "fa-solid fa-earth-asia",
  Business: "fa-solid fa-briefcase",
  Economy: "fa-solid fa-coins",
  Tech: "fa-solid fa-microchip",
  Startup: "fa-solid fa-rocket",
};

const sidebarSvgIcons = {
  "FII / DII": "DII",
  Today: "Today",
  Sensex: "Sensex",
  Nifty: "Nifty",
  "Bank Nifty": "Economy",
  GIFT: "GIFT",
  SGX: "SGX",
  Screener: "SGX",
  India: "India",
  World: "World",
  Business: "Business",
  Economy: "Economy",
  Tech: "Tech",
  Startup: "Startup",
};

const sidebarLinkTextStyle = {
  fontSize: "0.875rem",
  lineHeight: 1.5,
};

const portfolioSlides = [
  {
    tag: "PORTFOLIO 2026",
    title: "Alpha India Portfolio",
    description: "One focused portfolio, built for the year ahead.",
    features: ["18 handpicked stocks", "Research-backed", "Regular reviews"],
    action: "See the 18 Stocks",
    href: "https://equitypandit.in/portfolio",
    background: "linear-gradient(150deg, #0b2a5b, #1d6fe8)",
  },
  {
    tag: "MID-TERM INVESTING",
    title: "EP – Multibagger",
    description: "For investors who think in years, not days.",
    features: ["Mid-term view", "Growth-focused", "Advisor guidance"],
    action: "Explore Multibagger",
    href: "https://equitypandit.in/next-multibagger",
    background: "linear-gradient(150deg, #0a3d2e, #0fb584)",
  },
  {
    tag: "SHORT + LONG TERM",
    title: "WealthX",
    description: "Opportunities don't wait. Neither should you.",
    features: [
      "Curated stocks portfolio",
      "Monthly stock ideas",
      "Research-backed",
    ],
    action: "Explore WealthX",
    href: "https://equitypandit.in/new-wealthx",
    background: "linear-gradient(150deg, #3a1d6e, #7a4bd6)",
  },
];

export function CommonSidebar({
  ariaLabel = "Related links",
  groups = defaultSidebarGroups,
  prefetch,
  deferIcons = false,
  excludeGroups = [],
  titleOverrides = {},
  showPortfolioPromo = false,
  asideClassName = "",
  variant = "default",
  showPremiumAdvisory = false,
}) {
  const sidebarGroups = (variant === "ipo" ? ipoSidebarGroups : groups).filter(
    (group) => !excludeGroups.includes(group.title),
  );

  return (
    <CommonAside ariaLabel={ariaLabel} className={asideClassName}>
      {showPremiumAdvisory ? (
        <div className="d-grid gap-3">
          <PremiumAdvisoryPanel prefetch={prefetch} />
        </div>
      ) : null}
      {sidebarGroups.map((group) => (
        <div className="d-grid gap-3" key={group.title}>
          <CommonSidebarPanel
            group={group}
            prefetch={prefetch}
            deferIcons={deferIcons}
            titleOverride={titleOverrides[group.title]}
          />
        </div>
      ))}
      {showPortfolioPromo ? <PortfolioPromoCarousel /> : null}
    </CommonAside>
  );
}

export function ScreenerSidebar() {
  const stocksByPriceGroup = {
    title: "Stocks by Price",
    links: [
      ["Below ₹10", "/screener/stocks-under-10-rs"],
      ["Below ₹20", "/screener/stocks-under-20-rs"],
      ["Below ₹40", "/screener/stocks-under-40-rs"],
      ["Below ₹50", "/screener/stocks-under-50-rs"],
      ["Below ₹100", "/screener/stocks-under-100-rs"],
      ["Below ₹500", "/screener/stocks-under-500-rs"],
      ["Below ₹1000", "/screener/stocks-under-1000-rs"],
    ],
  };

  return (
    <CommonSidebar
      ariaLabel="Market screener related links"
      prefetch={false}
      groups={[
        ...defaultSidebarGroups.filter((group) => group.title !== "Screener"),
        stocksByPriceGroup,
      ]}
      excludeGroups={[
        "Index Composition",
        "Market Today",
        "News",
        "Download Historical Data",
      ]}
      showPremiumAdvisory
      showPortfolioPromo
    />
  );
}

export function PortfolioPromoCarousel({ initialIndex = 0 }) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const slide = portfolioSlides[activeIndex];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % portfolioSlides.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="d-grid gap-1">
      <section
        className="d-flex flex-column rounded-3 p-3 text-white"
        style={{ background: slide.background, minHeight: 250 }}
        aria-live="polite"
        aria-label="Portfolio promotions"
      >
        <span
          className="badge align-self-start rounded-pill fw-bold mb-2"
          style={{ backgroundColor: "#f5b400", color: "#0b2a5b" }}
        >
          {slide.tag}
        </span>
        <h2 className="h5 fw-bold mb-1">{slide.title}</h2>
        <p className="small mb-2">{slide.description}</p>
        <div className="d-flex flex-wrap gap-1 mb-auto">
          {slide.features.map((feature) => (
            <span
              className="badge rounded-pill text-white fw-normal"
              style={{ backgroundColor: "rgba(255, 255, 255, .16)" }}
              key={feature}
            >
              {feature}
            </span>
          ))}
        </div>
        <Link
          href={slide.href}
          className="btn btn-light w-100 fw-semibold text-primary mt-auto"
          style={{ color: "#0b2a5b" }}
          target={slide.href.startsWith("http") ? "_blank" : undefined}
          rel={
            slide.href.startsWith("http") ? "noopener noreferrer" : undefined
          }
        >
          {slide.action} <span aria-hidden="true">{`\u2192`}</span>
        </Link>
      </section>
      <div
        className="d-flex justify-content-center align-items-center gap-2 py-1"
        role="group"
        aria-label="Choose portfolio promotion"
      >
        {portfolioSlides.map((item, index) => (
          <button
            key={item.tag}
            type="button"
            className="border-0 rounded-pill p-0"
            style={{
              width: activeIndex === index ? 20 : 8,
              height: 7,
              backgroundColor:
                activeIndex === index
                  ? "var(--bs-primary)"
                  : "var(--bs-secondary-bg)",
            }}
            aria-label={`Show ${item.tag}`}
            aria-pressed={activeIndex === index}
            onClick={() => setActiveIndex(index)}
          />
        ))}
      </div>
      <section
        className="border rounded-3 p-3 mt-2"
        aria-labelledby="portfolio-how-it-works"
      >
        <h2 id="portfolio-how-it-works" className="h6 fw-bold mb-2">
          How it works
        </h2>
        {[
          ["Free call with our advisor", "Understand your goals and risk"],
          [
            "Choose your service",
            "Alpha India Portfolio, EP – Multibagger or WealthX",
          ],
          ["Invest and track", "Regular updates and reviews"],
        ].map(([title, description], index) => (
          <div
            className={`d-flex align-items-start gap-2 py-2 ${index < 2 ? "border-bottom" : ""}`}
            key={title}
          >
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-circle text-white fw-bold flex-shrink-0"
              style={{
                width: 26,
                height: 26,
                backgroundColor: "#0b2a5b",
                fontSize: 12,
              }}
            >
              {index + 1}
            </span>
            <div className="small fw-semibold">
              {title}
              <span className="d-block text-body-secondary fw-normal">
                {description}
              </span>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function PremiumAdvisoryPanel({ prefetch }) {
  const [showMessages, setShowMessages] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShowMessages(true);
      return undefined;
    }

    const frame = window.requestAnimationFrame(() => setShowMessages(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const messageStyle = (delay) => ({
    opacity: showMessages ? 1 : 0,
    transform: showMessages ? "translateY(0)" : "translateY(6px)",
    transition: `opacity .4s ease ${delay}s, transform .4s ease ${delay}s`,
  });

  return (
    <section
      className="overflow-hidden rounded-3 border text-body-emphaisis"
      aria-label="Sample Ask The Analyst conversation"
    >
      <div className="d-flex align-items-center gap-2 bg-black px-2 py-2 text-white">
        <img
          src="/images/home/EP.svg"
          alt="EquityPandit"
          width="26"
          height="26"
          className="flex-shrink-0 rounded-1"
        />
        <div className="flex-grow-1">
          <strong className="d-block small lh-sm">Ask The Analyst</strong>
          <span className="d-block small text-white-50">
            Instant stock insights
          </span>
        </div>
        <span className="badge rounded-pill bg-warning text-dark flex-shrink-0">
          Sample
        </span>
      </div>
      <div className="d-flex flex-column gap-2 p-3 small">
        <div
          className="align-self-end w-75 rounded-3 bg-primary px-2 py-2 text-white"
          style={messageStyle(0.2)}
        >
          I want to know the short term view for SBIN.
          <span className="d-block small text-end text-white-50">
            12:25 PM ✓
          </span>
        </div>
        <div className="d-flex align-items-start gap-2" style={messageStyle(1)}>
          <img
            src="/images/home/EP.svg"
            alt="EP"
            width="24"
            height="24"
            className="flex-shrink-0 rounded-1"
          />
          <div className="w-75 rounded-3 bg-secondary bg-opacity-10 px-2 py-2">
            SBIN trend is <strong className="text-danger">negative</strong>.
            <span className="d-block small text-end text-secondary">
              12:25 PM
            </span>
          </div>
        </div>
        <div
          className="d-flex align-items-start gap-2"
          style={messageStyle(1.8)}
        >
          <img
            src="/images/home/EP.svg"
            alt="EP"
            width="24"
            height="24"
            className="flex-shrink-0 rounded-1"
          />
          <div className="w-75 rounded-3 bg-secondary bg-opacity-10 px-2 py-2">
            <p className="mb-0">
              Hold shorts below <strong className="text-primary">1148</strong>{" "}
              and Consider longs above{" "}
              <strong className="text-primary">1148</strong>.
            </p>
            <span className="d-block small text-end text-secondary">
              12:25 PM
            </span>
          </div>
        </div>
      </div>
      <div className="px-3 pb-3">
        <Link
          className="btn btn-warning w-100 fw-semibold"
          href="/ask-the-analyst"
          prefetch={prefetch}
        >
          <i className="fa-solid fa-magnifying-glass me-2" aria-hidden="true" />
          Ask the analyst
        </Link>
      </div>
    </section>
  );
}
export function CommonSidebarPanel({ group, titleOverride, prefetch, deferIcons }) {
  const title = titleOverride || group.title;
  if (group.title === "Index Composition") {
    return <IndexCompositionPanel title={title} prefetch={prefetch} />;
  }

  if (group.title === "Stocks by Price") {
    return (
      <StocksByPricePanel group={group} title={title} prefetch={prefetch} />
    );
  }

  if (group.title === "Market Today" || group.title === "News") {
    return (
      <IconLinkGridPanel
        group={group}
        title={title}
        prefetch={prefetch}
        deferIcons={deferIcons}
        iconMap={
          group.title === "News" ? defaultNewsIcons : defaultMarketTodayIcons
        }
      />
    );
  }

  return (
    <LinkListPanel
      group={group}
      prefetch={prefetch}
      showChevron={
        group.title === "Screener" ||
        group.title === "Download Historical Data" ||
        group.title === "IPO"
      }
      linkClassName={
        group.title === "Screener"
          ? "screener-sidebar-link fii-index-row text-body text-decoration-none"
          : "fii-index-row text-body text-decoration-none"
      }
    />
  );
}

function StocksByPricePanel({ group, title, prefetch }) {
  return (
    <div
      className="dashboard-card seo-link-panel overflow-hidden border rounded-2 bg-body shadow-none p-0"
      style={{ "--bs-border-radius": "0.65rem" }}
    >
      <SidebarPanelHeader title={title} />
      <div className="row row-cols-2 g-2 px-3 py-2 text-center">
        {group.links.map(([label, href], index) => (
          <div
            className={`col${index === group.links.length - 1 ? " w-100" : ""}`}
            key={href}
          >
            <Link
              className="d-flex h-100 align-items-center justify-content-center border rounded-3 px-2 py-2 small text-decoration-none text-body"
              href={href}
              prefetch={prefetch}
            >
              {label}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SidebarPanelHeader({ title }) {
  return (
    <h2 className="m-0 text-body-emphasis h6 fw-bold">
      <span className="d-block mx-3 py-2 border-bottom">{title}</span>
    </h2>
  );
}

export function IndexCompositionPanel({
  title,
  rows = defaultIndexCompositionRows,
  prefetch,
}) {
  return (
    <div
      className="seo-link-panel overflow-hidden border rounded-2 bg-body p-0"
      style={{ "--bs-border-radius": "0.65rem" }}
    >
      <SidebarPanelHeader title={title} />

      <div className="px-3 py-2">
        {rows.map((row, index) => (
          <Link
            className="fii-index-row text-body text-decoration-none"
            href={row.href}
            prefetch={prefetch}
            key={`${row.label}-${index}`}
            style={sidebarLinkTextStyle}
          >
            <span className="text-truncate">{row.label}</span>

            <i className="fa-solid fa-chevron-right" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}

export function IconLinkGridPanel({
  group,
  title = group.title,
  iconMap = defaultMarketTodayIcons,
  prefetch,
  deferIcons,
}) {
  return (
    <div
      className="dashboard-card seo-link-panel overflow-hidden border rounded-2 bg-body shadow-none p-0"
      style={{ "--bs-border-radius": "0.65rem" }}
    >
      <SidebarPanelHeader title={title} />

      <div className="row row-cols-3 g-2 px-3 py-3 text-center align-items-stretch">
        {group.links.map(([label, href]) => {
          const iconClassName = iconMap[label] || "fa-solid fa-chart-column";
          const svgIcon = sidebarSvgIcons[label];

          return (
            <div className="col d-flex" key={href}>
              <Link
                className="d-flex w-100 h-100 flex-column align-items-center justify-content-start gap-2 text-center text-decoration-none text-body"
                href={href}
                prefetch={prefetch}
              >
                {svgIcon ? (
                  <img
                    className="sidebar-grid-icon object-fit-contain img-fluid"
                    src={`/images/sidebar/${svgIcon}.svg`}
                    loading={deferIcons ? "lazy" : undefined}
                    fetchPriority={deferIcons ? "low" : undefined}
                    alt=""
                    width="25"
                    height="25"
                    aria-hidden="true"
                  />
                ) : (
                  <i
                    className={`${iconClassName} sidebar-grid-icon`}
                    // style={{
                    //   color: "#0d6efd",
                    //   fontSize: "1.25rem",
                    //   lineHeight: "1.25rem",
                    //   margin: "0.15rem 0",
                    // }}
                    aria-hidden="true"
                  />
                )}
                <small className="d-block lh-sm text-wrap px-1 fw-normal">
                  {label}
                </small>
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LinkListPanel({
  group,
  showChevron = false,
  prefetch,
  linkClassName = "fii-index-row text-body text-decoration-none",
}) {
  return (
    <div
      className="dashboard-card seo-link-panel overflow-hidden border rounded-2 bg-body shadow-none p-0"
      style={{ "--bs-border-radius": "0.65rem" }}
    >
      <SidebarPanelHeader title={group.title} />

      <ul className="list-unstyled m-0 px-2">
        {group.links.map(([label, href]) => (
          <li className="border-bottom" key={href}>
            <Link
              className={linkClassName}
              href={href}
              prefetch={prefetch}
              style={sidebarLinkTextStyle}
            >
              <span className="text-truncate">{label}</span>

              {showChevron ? (
                <i
                  className={
                    group.title === "Screener"
                      ? "fa-solid fa-chevron-right screener-sidebar-arrow"
                      : "fa-solid fa-chevron-right"
                  }
                  aria-hidden="true"
                />
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
