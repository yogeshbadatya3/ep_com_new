import Image from "next/image";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { getBreadcrumbs } from "../../../lib/page-data";
import { createRouteMetadata } from "../../route-metadata";
import { getRobots } from "../../../lib/seo-env";
import { siteUrl } from "../../../lib/routes";
import { AdvertisingRateTable } from "./advertising-rate-table";

export const revalidate = 0;

const pageUrl = `${siteUrl}/advertise-with-us`;
const pageImage = `${siteUrl}/images/brand/favicon-192x192.png`;
const publisherName = "Equitypandit Financial Services Pvt. Ltd.";
// Same description as the live www.equitypandit.com/advertise/ page
const pageDescription =
  "Reach the Right Audience, Maximize Your Impact. By advertising with us, your brand gets direct access to a premium audience actively seeking financial solutions, investment opportunities, and market intelligence.";
const routeMetadata = createRouteMetadata("/advertise-with-us");

const adOfferings = [
  {
    id: "gift-nifty-top",
    placement: "GIFT Nifty page top banner",
    size: "970 x 250",
    monthlyViews: "2,700,000+",
    cpm: "₹95",
    oneMonth: "₹256,500",
    threeMonths: "₹513,000",
  },
  {
    id: "gift-nifty-middle",
    placement: "GIFT Nifty page middle banner",
    size: "970 x 250, 300 x 250",
    monthlyViews: "2,700,000+",
    cpm: "₹60",
    oneMonth: "₹162,000",
    threeMonths: "₹324,000",
  },
  {
    id: "gift-nifty-bottom",
    placement: "GIFT Nifty page bottom banner",
    size: "970 x 250",
    monthlyViews: "2,700,000+",
    cpm: "₹27",
    oneMonth: "₹72,900",
    threeMonths: "₹145,800",
  },
  {
    id: "broker-button",
    placement: "Broker button across all pages",
    size: "Logo and name in one of six units",
    monthlyViews: "3,500,000+",
    cpm: "₹27",
    oneMonth: "₹94,500",
    threeMonths: "₹189,000",
  },
  {
    id: "sticky-link",
    placement: "Sticky full-width link across the website",
    size: "Responsive by device",
    monthlyViews: "3,500,000+",
    cpm: "₹175",
    oneMonth: "₹612,500",
    threeMonths: "₹1,225,000",
  },
  {
    id: "header-banner",
    placement: "Top header banner near logo",
    size: "750 x 160",
    monthlyViews: "3,500,000+",
    cpm: "₹60",
    oneMonth: "₹210,000",
    threeMonths: "₹420,000",
  },
];

export const metadata = {
  ...routeMetadata,
  description: pageDescription,
  authors: [{ name: publisherName }],
  creator: publisherName,
  publisher: publisherName,
  category: "Finance",
  robots: getRobots(),
  alternates: { ...routeMetadata.alternates, canonical: "/advertise-with-us" },
  openGraph: {
    ...routeMetadata.openGraph,
    description: pageDescription,
    url: pageUrl,
    locale: "en_IN",
    images: [{ url: pageImage, width: 192, height: 192, alt: "EquityPandit" }],
  },
  twitter: {
    ...routeMetadata.twitter,
    description: pageDescription,
    images: [pageImage],
  },
};

export default function AdvertiseWithUsPage() {
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: "Advertise With EquityPandit",
      description: pageDescription,
      inLanguage: "en-IN",
      isPartOf: { "@id": `${siteUrl}/#website` },
      about: { "@id": `${siteUrl}/#organization` },
      breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        {
          "@type": "ListItem",
          position: 2,
          name: "Advertise With Us",
          item: pageUrl,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: "EquityPandit Advertising",
      provider: { "@id": `${siteUrl}/#organization` },
      areaServed: "IN",
      audience: {
        "@type": "Audience",
        audienceType: "Traders, investors and market enthusiasts",
      },
      url: pageUrl,
    },
  ];

  return (
    <main className="route-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <BootstrapPageShell>
        <Breadcrumbs breadcrumbs={getBreadcrumbs("/advertise-with-us")} />

        <div className="row g-4 align-items-center">
          <div className="col-lg-12">
            <h1
              id="advertise-title"
              className="fs-3 fw-bold lh-sm text-body-emphasis mb-0"
            >
              Advertise With EquityPandit
            </h1>
            <p className="fs-6 text-muted mb-3">
              <small>Reach the right audience. Make your campaign count.</small>
            </p>
            <p className="mb-2 text-body-emphasis">
              EquityPandit is a trusted name in stock market analysis, offering
              expert insights, trading strategies, and financial guidance to a
              highly engaged audience of traders, investors, and market
              enthusiasts.
            </p>
            <p className="mb-4 text-body-emphasis">
              By advertising with us, your brand gets direct access to a premium
              audience actively seeking financial solutions, investment
              opportunities, and market intelligence.{" "}
            </p>
            <h2
              id="inventory-title"
              className="fs-4 fw-bold mb-2 text-body-emphasis"
            >
              {/* Advertising inventory */}
              Our Ad Offerings
            </h2>
            <AdvertisingRateTable rows={adOfferings} />
            <h2
              id="other-options-title"
              className="fs-4 fw-bold mt-4 mb-3 text-body-emphasis"
            >
              Other advertising options
            </h2>
            <p className="fw-medium mb-1 text-body-emphasis">
              Criteria for Press Releases, Sponsored Content & Guest Posts:
            </p>
            <p className="small mb-3 text-body-emphasis">
              The content must be relevant to our website's audience (e.g.,
              traders, investors, financial analysts) and provide clear value
              through news, insights, or actionable information.
            </p>
            <p className="fw-medium mb-0 text-body-emphasis">
              Promotional Post
            </p>
            <p className="fw-medium mb-0 text-body-emphasis">Newsletters</p>
            <p className="fw-medium mb-3 text-body-emphasis">
              Magazine - ISMJ (Indian Stock Market Journal)
            </p>
            <p className="fw-bold mb-0 text-body-emphasis">Please Note:</p>
            <p className="fw-medium mb-0 text-body-emphasis">
              1. All prices are in INR
            </p>
            <p className="fw-medium mb-0 text-body-emphasis">
              2. Payment Mode will be 100% advance
            </p>
            <p className="fw-medium mb-3 text-body-emphasis">
              3. Your campaign will commence within 24-48 hours on the reciept
              of the payment.
            </p>
            <p className="fw-medium mb-0 text-body-emphasis">
              In case of any queries,
            </p>
            <p className="fw-medium mb-2 text-body-emphasis">
              Please feel free to contact Mr. Nihar Deshmukh
            </p>
            <div className="d-flex flex-xl-row flex-column gap-3 text-primary">
              <p className="mb-0">
                <a className="text-decoration-none" href="tel:+918128716207">
                  <i className="fa-solid fa-phone me-1"></i>+91 8128716207
                </a>
              </p>
              <p className="mb-0">
                <a
                  className="text-decoration-none"
                  href="mailto:sm@equitypandit.com"
                >
                  <i className="fa-solid fa-envelope me-1"></i>
                  sm@equitypandit.com
                </a>
              </p>
            </div>
          </div>
        </div>
        {/* 
        <section
          className="row g-4 border-top pt-4"
          aria-labelledby="other-options-title"
        >
          <div className="col-lg-8">
            <h2
              id="other-options-title"
              className="fs-4 fw-bold mb-3 text-body-emphasis"
            >
              Other advertising options
            </h2>
            <div className="row row-cols-1 row-cols-md-3 g-3">
              {[
                "Promotional posts",
                "Newsletters",
                "Indian Stock Market Journal",
              ].map((option) => (
                <div className="col" key={option}>
                  <div className="border-start border-3 border-primary ps-3 py-1 h-100">
                    <h3 className="fs-6 fw-bold mb-1 text-body-emphasis">
                      {option}
                    </h3>
                    <p className="small text-secondary mb-0">
                      Tailored placement for relevant financial audiences.
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <p className="small text-secondary mt-4 mb-0">
              Press releases, sponsored content and guest posts should be
              relevant to traders, investors and financial analysts, and provide
              useful news, insight or actionable information.
            </p>
          </div>
          <div className="col-lg-4">
            <div className="border-start border-3 border-primary ps-3">
              <h2 className="fs-5 fw-bold mb-2 text-body-emphasis">
                Talk to our media team
              </h2>
              <p className="mb-1">
                <a className="text-decoration-none" href="tel:+918128716207">
                  +91 8128716207
                </a>
              </p>
              <p className="mb-3">
                <a
                  className="text-decoration-none"
                  href="mailto:sm@equitypandit.com"
                >
                  sm@equitypandit.com
                </a>
              </p>
              <a
                className="btn btn-outline-primary"
                href="mailto:sm@equitypandit.com?subject=Advertising%20enquiry"
              >
                Send an enquiry
              </a>
            </div>
          </div>
        </section> */}
      </BootstrapPageShell>
    </main>
  );
}
