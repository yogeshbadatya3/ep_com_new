import { LayoutLink as Link } from "../components/layout-link";
import { EquityPanditLogo } from "../components/equity-pandit-logo";
import { Inter } from "next/font/google";
import {
  AccessibilityControls,
  AccessibilityHeaderButton,
} from "../components/accessibility-controls";
import { HeaderMarketTicker } from "../components/header-market-ticker";
import { HeaderScrollController } from "../components/header-scroll-controller";
import { HeaderSearch } from "../components/header-search";
import { NavMenuCloser } from "../components/nav-menu-closer";
import { Providers } from "./providers";
import { HeaderAuthClientOnly } from "../components/auth/HeaderAuthClientOnly";
import {
  companyLetters,
  indexCompanyLists,
  ipoExamples,
  newsCategories,
  titleFromSlug,
  siteUrl,
} from "../lib/routes";
import { marketMoverTabs, priceScanTabs } from "../lib/market-movers";
import { marketScanTabs } from "../lib/market-scan-pages";
import { getRobots } from "../lib/seo-env";
import { TrackingScripts } from "./tracking-scripts";
import "./scss/icons.scss";
import "./globals.css";
// Keep Bootstrap last so existing overrides retain their precedence.
import "./css/bootstrap-custom.min.css";
import { BootstrapPageShell } from "../components/bootstrap-page-shell";
import {
  MobileBottomNav,
  MobileNavDrawer,
} from "../components/mobile-bottom-nav";
import { MarketMoversFooterVisibility } from "../components/market-movers-footer-visibility";
import { RouteProgressBar } from "../components/route-progress-bar";
import { FixedCallbackButton } from "../components/fixed-callback-button";

// export const dynamic = "force-dynamic";
// export const revalidate = 0;

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

// const poppins = Poppins({
//   variable: "--font-poppins",
//   subsets: ["latin"],
//   weight: ["300", "400", "500", "600", "700", "800", "900"],
//   display: "swap",
// });

// Each inner array is one column of the Screener menu.
const headerScreenerColumns = [
  [
    { title: "Market Movers", tabs: marketMoverTabs },
    {
      title: "Ratings & Gaps",
      tabs: [
        ["top-fundamental-rating", "Top Fundamental"],
        ["top-technical-rating", "Top Technical"],
        ["gap-up-stocks", "Gap Up"],
        ["gap-down-stocks", "Gap Down"],
      ],
    },
  ],
  [
    { title: "Circuit & Performance", tabs: marketScanTabs("movers") },
    { title: "Technical Signals", tabs: marketScanTabs("signals") },
  ],
  [{ title: "Stocks by Price", tabs: priceScanTabs }],
];

// Main menu links, shared by the desktop menu and the phone drawer.
// `section` groups them in the drawer, `links` are dropdown sub-links and
// `screener` marks the Screener menu built from headerScreenerColumns.
const primaryNavItems = [
  { href: "/", label: "Home", section: "Markets" },
  { href: "/giftnifty", label: "Gift Nifty", section: "Markets" },
  { href: "/market-today", label: "Market Today", section: "Markets" },
  {
    href: "/ipo",
    label: "IPO",
    section: "Research",
    links: [
      ["/ipo/open", "Open IPOs"],
      ["/ipo/upcoming", "Upcoming IPOs"],
      ["/ipo/closed", "Closed IPOs"],
    ],
  },
  {
    href: "/news",
    label: "News",
    section: "Research",
    links: newsCategories.map((category) => [
      `/news/${category}`,
      titleFromSlug(category),
    ]),
  },
  { href: "/fii-dii-data", label: "FII DII", section: "Markets" },
  {
    href: "/screener/top-gainers",
    label: "Screener",
    section: "Research",
    screener: true,
  },
  { href: "/weekly-outlook", label: "Outlook", section: "Markets" },
];

const premiumNavLink = {
  href: "https://equitypandit.in/pricing",
  label: "Premium",
};

const publisherName = "EquityPandit Media";
const siteStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: publisherName,
      legalName: publisherName,
      url: siteUrl,
      image: `${siteUrl}/images/brand/favicon-192x192.png`,
      logo: `${siteUrl}/images/brand/favicon-192x192.png`,
      email: "info@equitypandit.com",
      telephone: "+91-8000816688",
      sameAs: [
        "https://www.facebook.com/equitypandit",
        "https://twitter.com/equitypandit",
        "https://www.linkedin.com/company/equitypandit",
      ],
      address: {
        "@type": "PostalAddress",
        streetAddress: "A-488, Vidhyut Nagar, Ajmer Road",
        addressLocality: "Jaipur",
        addressRegion: "Rajasthan",
        postalCode: "302019",
        addressCountry: "IN",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "EquityPandit",
      url: siteUrl,
      inLanguage: "en-IN",
      publisher: { "@id": `${siteUrl}/#organization` },
    },
  ],
};
const bannerAiPropertyKey = process.env.BANNERAI_PROPERTY_KEY || "";
const bannerAiApiOrigin =
  process.env.BANNERAI_API_ORIGIN || process.env.BANNERAI_API_URL || "";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  // maximumScale: 1,
};

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "EquityPandit - Stock Market Research, News and Screeners",
    template: "%s | EquityPandit",
  },
  description:
    "Track Indian stock market updates, GIFT Nifty, predictions, IPOs, screeners, technical scans and market news on EquityPandit.",
  applicationName: "EquityPandit",
  authors: [{ name: publisherName, url: siteUrl }],
  creator: publisherName,
  publisher: publisherName,
  category: "Finance",
  robots: getRobots(),
  // Same Facebook app id as the live www.equitypandit.com pages
  facebook: { appId: "348280475330978" },
  // No default canonical here: a page without its own would point to the
  // home page. Each page sets its own.
  icons: {
    icon: [
      {
        url: "/images/brand/favicon-32x32.png",
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: "/images/brand/favicon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
    shortcut: "/images/brand/favicon-32x32.png",
    apple: [
      {
        url: "/images/brand/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  openGraph: {
    type: "website",
    siteName: "EquityPandit",
    title: "EquityPandit - Stock Market Research, News and Screeners",
    description:
      "Market data, predictions, IPOs, screeners, scans, news and user tools.",
    images: [{
      url: "/images/brand/favicon-192x192.png",
      width: 192,
      height: 192,
      alt: "EquityPandit - Stock Market Updates",
    }],
  },
  twitter: {
    card: "summary_large_image",
    title: "EquityPandit - Stock Market Research, News and Screeners",
    description:
      "Market data, predictions, IPOs, screeners, scans, news and user tools.",
    images: ["/images/brand/favicon-192x192.png"],
  },
};

export default async function RootLayout({ children }) {
  return (
    <html
      className={inter.variable}
      lang="en-IN"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className={inter.className}>
        {/* {bannerAiPropertyKey && bannerAiApiOrigin ? (
          <Script
            id="bannerai-sdk"
            src="https://bannerai.vruxsol.com/sdk/web/bannerai.js"
            data-property-key={bannerAiPropertyKey}
            data-api={bannerAiApiOrigin}
            strategy="afterInteractive"
          />
        ) : null} */}

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(siteStructuredData).replace(/</g, "\\u003c"),
          }}
        />
        <TrackingScripts />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var saved = JSON.parse(localStorage.getItem("ep-accessibility") || "{}");
                var root = document.documentElement;
                var theme = saved.theme || "light";
                root.dataset.theme = theme;
                root.dataset.bsTheme = theme;
                root.dataset.fontScale = saved.fontScale || "normal";
                var fontPercentages = { smallest: 80, smaller: 88, normal: 100, large: 112, larger: 125 };
                root.style.fontSize = (fontPercentages[saved.fontScale] || 100) + "%";
                root.dataset.contrast = saved.highContrast ? "high" : "standard";
                root.dataset.motion = saved.reduceMotion ? "reduced" : "standard";
              } catch (error) {}
            `,
          }}
        />
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <Providers>
          <div className="min-vh-100">
            <header className="site-header">
              <HeaderScrollController />
              <NavMenuCloser />
              <RouteProgressBar />
              <HeaderMarketTicker />

              <div className="brand-search-bar text-light">
                <div className="container-fluid px-2 px-xl-4">
                  {/* One row on desktop: logo, menu, search, account. */}
                  <div className="header-bar d-flex flex-wrap flex-lg-nowrap align-items-center gap-2 gap-lg-3 gap-xxl-4 py-2">
                    <MobileNavDrawer
                      items={primaryNavItems}
                      screenerGroups={headerScreenerColumns.flat()}
                      premium={premiumNavLink}
                    />
                    <div className="d-flex align-items-center gap-2 gap-md-3 col-auto order-1 me-auto me-lg-0">
                      <Link
                        className="brand flex-shrink-0 d-inline-flex align-items-center"
                        href="/"
                      >
                        <EquityPanditLogo width={133} height={22} fetchPriority="high" />
                      </Link>
                    </div>
                    {/* Phones: hidden until the bottom-nav search button opens
                        it (see .header-search-slot and MobileBottomNav). */}
                    <div className="header-search-slot col-12 col-lg order-3 order-lg-3">
                      <div className="d-flex align-items-center gap-2">
                        <a
                          className="header-algo-ad align-items-center justify-content-center text-nowrap"
                          href="https://aliceblueonline.com/product/1lyalgos?utm_source=pr_iconicwebtech_equitypandit&utm_medium=cta_homepage&utm_campaign=iconicwebtech_equitypandit_cta_1lyalgo_pr_nov2026&utm_content=1lyalgo_aliceblue"
                          target="_blank"
                          rel="sponsored noopener noreferrer"
                        >
                          <img
                            className="header-algo-logo"
                            src="/images/partners/aliceblue.svg"
                            alt="Alice Blue"
                            width={49}
                            height={21}
                          />
                          Free Algo Trading
                        </a>
                        <HeaderSearch placeholder="Search a company" />
                      </div>
                    </div>
                    <div className="d-flex align-items-center order-2 order-lg-4 ms-auto">
                      {/* <AccessibilityHeaderButton /> */}
                      <HeaderAuthClientOnly />
                    </div>

                    {/* Mobile: only the fixed drawer is visible, so this takes no space. */}
                    <div className="topbar position-absolute">
                      <input
                        className="mobile-nav-check"
                        type="checkbox"
                        id="mobile-nav-toggle"
                        aria-hidden="true"
                        suppressHydrationWarning
                      />
                      <label
                        className="mobile-nav-backdrop"
                        htmlFor="mobile-nav-toggle"
                        aria-hidden="true"
                      />
                      <div className="container-fluid px-2 px-xl-4 topbar-content">
                        {/* <div className="container-fluid px-4 topbar-content"> */}
                        <div className="mobile-nav-panel">
                          <div className="mobile-nav-head">
                            <Link className="brand mobile-nav-brand" href="/">
                              <span className="fw-bold">EquityPandit</span>
                            </Link>
                            <label
                              className="mobile-nav-close"
                              htmlFor="mobile-nav-toggle"
                            >
                              <i
                                className="fa-solid fa-xmark"
                                aria-hidden="true"
                              />
                              <span className="visually-hidden">
                                Close navigation
                              </span>
                            </label>
                          </div>
                          <nav
                            className="nav position-relative order-lg-2 flex-lg-grow-0 align-self-lg-stretch gap-1"
                            aria-label="Primary navigation"
                          >
                            {primaryNavItems.map(
                              ({ href, label, links, screener }) => (
                                <div
                                  // position-static: the Screener menu spans the whole <nav>.
                                  className={`nav-item ${screener ? "position-static" : "position-relative"}`}
          /*  */                        key={href}
                                >
                                  <Link href={href}>{label}</Link>
                                  {links || screener ? (
                                    <button
                                      className="d-inline-flex d-lg-none align-items-center justify-content-center p-0 ms-1 border-0 bg-transparent text-reset"
                                      type="button"
                                      aria-label={`Toggle ${label} submenu`}
                                      aria-expanded="false"
                                      data-nav-menu-toggle
                                    >
                                      <i
                                        className="fa-solid fa-caret-down"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  ) : null}
                                  {links ? (
                                    <div className="nav-menu">
                                      {links.map(([linkHref, linkLabel]) => (
                                        <Link
                                          href={linkHref}
                                          key={linkHref}
                                          prefetch={false}
                                        >
                                          {linkLabel}
                                        </Link>
                                      ))}
                                    </div>
                                  ) : null}
                                  {screener ? (
                                    <div className="nav-menu w-100 mw-100 p-0 rounded-bottom-3 shadow-lg">
                                      <div className="d-flex flex-column flex-lg-row gap-3 gap-lg-4 p-3">
                                        {headerScreenerColumns.map((groups) => (
                                          <div
                                            className="col-lg d-flex flex-column gap-3"
                                            key={groups[0].title}
                                          >
                                            {groups.map(({ title, tabs }) => (
                                              <div key={title}>
                                                <p className="small fw-semibold mb-1 pb-2 border-bottom border-secondary border-opacity-25">
                                                  {/* The drawer is dark, the desktop panel is light. */}
                                                  <span className="d-none d-lg-inline text-body-emphasis">
                                                    {title}
                                                  </span>
                                                  <span className="d-lg-none">
                                                    {title}
                                                  </span>
                                                </p>
                                                {tabs.map(([slug, label]) => (
                                                  <Link
                                                    href={`/screener/${slug}`}
                                                    key={slug}
                                                    prefetch={false}
                                                  >
                                                    {label}
                                                  </Link>
                                                ))}
                                              </div>
                                            ))}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  ) : null}
                                </div>
                              ),
                            )}
                            <div className="nav-item position-relative">
                              <Link
                                className="premium-link fw-bold"
                                href={premiumNavLink.href}
                                target="_blank"
                              >
                                <i
                                  className="fa-solid fa-gem"
                                  aria-hidden="true"
                                />
                                {premiumNavLink.label}
                              </Link>
                            </div>
                          </nav>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </header>
            <div id="main-content" tabIndex={-1}>
              {children}
            </div>
            <FixedCallbackButton />
            <MarketMoversFooterVisibility mobileNav={<MobileBottomNav />}>
              <BootstrapPageShell>
                <div className="footer-grid">
                  <FooterColumn
                    title="Market Today"
                    links={[
                      ["Market Prediction", "/prediction"],
                      ["FII & DII Activity", "/fii-dii-data"],
                      ["Market Today", "/market-today"],
                      ["Sensex Today", "/indices/bse-sensex"],
                      ["Nifty Today", "/indices/nifty-50"],
                      ["BankNifty Today", "/indices/nifty-bank"],
                      ["Gift Nifty Live Today", "/giftnifty"],
                      ["SGX Nifty Live Today", "/sgxnifty"],
                    ]}
                  />
                  <FooterColumn
                    title="Historical Data"
                    links={[
                      ["Tata Motors Historical Data", "/historical-data/tmcv"],
                      ["Reliance Historical Data", "/historical-data/reliance"],
                      ["SBI Historical Data", "/historical-data/sbin"],
                      [
                        "Suzlon Energy Historical Data",
                        "/historical-data/suzlon",
                      ],
                      ["Wipro Historical Data", "/historical-data/wipro"],
                    ]}
                  />
                  <FooterColumn
                    title="Index Composition"
                    links={indexCompanyLists.map(({ name, path }) => [
                      `${name} Companies & Weightage`, path,
                    ])}
                  />
                  <div className="footer-stack d-grid">
                    <FooterColumn
                      title="Quick Links"
                      links={[
                        // ["Unicorn Scans", "/scans"],
                        ["Stockfact Screener", "/stockfact"],
                        ["Screener", "/screener"],
                        ["Technical Chart", "/technical-chart/BSE"],
                        // ["Result Calendar", "/corporate-events"],
                      ]}
                    />
                    <AccessibilityControls />
                  </div>
                  <div className="footer-stack d-grid">
                    <FooterColumn
                      title="Legal & Privacy"
                      links={[
                        ["Terms and Conditions", "/terms-and-conditions"],
                        ["Privacy Policy", "/privacy-policy"],
                        ["Disclaimer", "/disclaimer"],
                      ]}
                    />
                    <FooterColumn
                      title="Support"
                      links={[
                        ["About Us", "/about-us"],
                        ["Contact Us", "/contact-us"],
                        ["Careers", "https://equitypandit.in/careers"],
                        ["Advertise With Us", "/advertise-with-us"],
                      ]}
                    />
                  </div>
                  <FooterColumn
                    title={
                      <span className="footer-dhan">
                        <span>ध</span> dhan
                      </span>
                    }
                    links={[
                      [
                        "Dhan Charts",
                        "https://dhan.co/tradingview/?utm_source=equitypandit&utm_medium=referral",
                      ],
                      [
                        "Live Option Chain",
                        "https://dhan.co/option-chain/?utm_source=equitypandit&utm_medium=referral",
                      ],
                      [
                        "NSE Option Chain",
                        "https://dhan.co/option-chain/nse/?utm_source=equitypandit&utm_medium=referral",
                      ],
                      [
                        "MCX Commodity Option Chain",
                        "https://dhan.co/option-chain/commodity/?utm_source=equitypandit&utm_medium=referral",
                      ],
                      [
                        "Mutual Fund Screener",
                        "https://dhan.co/mutual-funds/all-mutual-funds/?utm_source=equitypandit&utm_medium=referral",
                      ],
                      [
                        "Upcoming NFOs",
                        "https://dhan.co/nfo/?utm_source=equitypandit&utm_medium=referral",
                      ],
                      [
                        "Upcoming IPOs",
                        "https://dhan.co/ipo/?utm_source=equitypandit&utm_medium=referral",
                      ],
                      [
                        "Explore MTF at 12.49% p.a.",
                        "https://dhan.co/margin-trading-facility/?utm_source=equitypandit&utm_medium=referral",
                      ],
                      [
                        "Learn with Dhan",
                        "https://dhan.co/blog/?utm_source=equitypandit&utm_medium=referral",
                      ],
                    ]}
                  />
                </div>
                <FooterCompanyLetters />
                <div className="footer-note">
                  <p>Market data is provided for information and research.</p>
                  <p>Use independent judgment before trading or investing.</p>
                </div>
                <p className="footer-disclaimer">
                  Disclaimer : There is no guarantee of profits or no exceptions
                  from losses. The investment advice provided is solely the
                  personal views of the research team. Equitypandit will not
                  accept any liability for loss or damage as a result of
                  reliance on the information contained within this website
                  including data, quotes, charts and buy/sell signals. Please be
                  fully informed regarding the risks and costs associated with
                  trading the financial markets, it is one of the riskiest
                  investment forms possible. Therefore, Equitypandit doesn't
                  bear any responsibility for any trading losses you might incur
                  as a result of using this data.
                </p>
              </BootstrapPageShell>
              <div className="footer-copy">
                @2026 - <Link href="/">Equitypandit Media Corp.</Link> All Right
                Reserved.
              </div>
            </MarketMoversFooterVisibility>
          </div>
        </Providers>
      </body>
    </html>
  );
}

function FooterColumn({ title, links }) {
  return (
    <div className="footer-column min-w-0">
      {/* Not a heading: the site-wide footer would add 8 H2s to every page */}
      <p className="footer-title">{title}</p>
      <ul className="footer-links d-grid list-unstyled m-0">
        {links.map(([label, href]) => (
          <li key={`${label}-${href}`}>
            <Link href={href}>{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Prefetch is off so this site-wide footer does not send 26 background
// requests on every page view.
function FooterCompanyLetters() {
  return (
    <nav
      className="d-flex flex-wrap align-items-center row-gap-1 mt-5 small fw-semibold"
      aria-label="Stocks by first letter"
    >
      <Link
        href="/companies"
        prefetch={false}
        className="link-light link-underline-opacity-0 link-underline-opacity-100-hover fw-bold py-1 pe-2"
      >
        Stocks:
      </Link>
      {companyLetters.map((letter, index) => (
        <Link
          key={letter}
          href={`/companies/${letter}`}
          prefetch={false}
          className={`link-light link-underline-opacity-0 link-underline-opacity-100-hover px-2 py-1 ${index < companyLetters.length - 1 ? "border-end border-white border-opacity-25" : ""}`}
        >
          {letter}
        </Link>
      ))}
    </nav>
  );
}
