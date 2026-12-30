import { notFound } from "next/navigation";
import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { getBreadcrumbs } from "../../../../lib/page-data";
import { siteUrl } from "../../../../lib/routes";
import { createRouteMetadata } from "../../../route-metadata";
import { Breadcrumbs } from "../../../../components/breadcrumbs";
import { CommonSidebar } from "../../../../components/common/common-sidebar";
import { StickySidebar } from "../../../../components/common/sticky-sidebar";
import {
  formatIpoDate,
  formatIpoNumber,
  formatIpoPriceBand,
  hasIpoValue,
  NOT_ANNOUNCED,
  getIpoListing,
  getIpoSynopsis,
  getIpoCompanyName,
  getIpoSlug,
} from "../../../../lib/services/ipo";
import InfoPopover from "../../../../components/InfoPopover";
import { getRobots } from "../../../../lib/seo-env";
import { Suspense } from "react";
import { MarketPredictionCard } from "../../../../components/common/market-prediction-card";
import { getMarketPredictions } from "../../../../lib/services/predictions";

export const dynamicParams = true;
export const dynamic = "force-dynamic";
export const revalidate = 0;

function getIpoDescription(companyName) {
  const text = `View ${companyName} IPO details, including price band, issue dates, lot size and company information.`;
  if (text.length <= 155) return text;

  const clipped = text.slice(0, 152);
  const lastSpace = clipped.lastIndexOf(" ");
  return `${(lastSpace > 100 ? clipped.slice(0, lastSpace) : clipped).trimEnd()}...`;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const ipo = await getIpoSynopsisBySlug(slug);
  const routeMetadata = createRouteMetadata(`/ipo/${slug}`);

  if (!ipo) notFound();

  const title = `${ipo.lname} IPO: Price & Dates`;
  const description = getIpoDescription(ipo.lname);

  return {
    ...routeMetadata,
    title,
    description,
    keywords: [
      `${ipo.lname} IPO`,
      `${ipo.lname} IPO price band`,
      `${ipo.lname} IPO dates`,
      `${ipo.lname} IPO lot size`,
    ],
    robots: getRobots(),
    alternates: {
      ...routeMetadata.alternates,
      canonical: `/ipo/${slug}`,
    },
    openGraph: {
      ...routeMetadata.openGraph,
      title: `${title} | EquityPandit`,
      description,
      url: `${siteUrl}/ipo/${slug}`,
      siteName: "EquityPandit",
      type: "website",
    },
    twitter: {
      ...routeMetadata.twitter,
      card: "summary_large_image",
      title: `${title} | EquityPandit`,
      description,
    },
  };
}

export default async function IpoDetailPage({ params }) {
  const { slug } = await params;
  const ipo = await getIpoSynopsisBySlug(slug);

  if (!ipo) notFound();

  const description = getIpoDescription(ipo.lname);

  const addressParts = getIpoAddressParts(ipo);
  const { streetAddress, addressLocality, addressRegion, postalCode } =
    addressParts;
  const address = [streetAddress, addressLocality, addressRegion, postalCode]
    .filter(Boolean)
    .join(", ");
  const postalAddress = address ? {
    "@type": "PostalAddress",
    streetAddress: streetAddress || undefined,
    addressLocality,
    addressRegion,
    postalCode,
    addressCountry: "IN",
  } : undefined;
  const breadcrumbs = getBreadcrumbs(`/ipo/${slug}`);
  const pageUrl = `${siteUrl}/ipo/${slug}`;
  const website = normalizeWebsite(ipo.internet);
  const marketPredictionsPromise = getMarketPredictions(undefined, {
    symbols: ["NIFTY", "BANKNIFTY", "SENSEX"],
  }).catch(() => []);

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      name: `${ipo.lname} IPO: Price & Dates`,
      description,
      url: pageUrl,
      inLanguage: "en-IN",
      isPartOf: {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "EquityPandit",
        url: siteUrl,
      },
      publisher: { "@id": `${siteUrl}/#organization` },
      breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      mainEntity: { "@id": `${pageUrl}#ipo` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: siteUrl,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "IPO",
          item: `${siteUrl}/ipo`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: `${ipo.lname} IPO`,
          item: pageUrl,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FinancialProduct",
      "@id": `${pageUrl}#ipo`,
      name: `${ipo.lname} IPO`,
      description,
      url: pageUrl,
      provider: {
        "@type": "Organization",
        name: ipo.lname,
        image: getIpoOrganizationImage(ipo),
        ...(website ? { url: website } : {}),
        ...(hasIpoValue(ipo.email) ? { email: ipo.email } : {}),
        ...(hasIpoValue(ipo.tel1) ? { telephone: ipo.tel1 } : {}),
        address: postalAddress,
      },
    },
  ];

  return (
    <main className="ipo-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <BootstrapPageShell>
        <div className="row g-4 align-items-start seo-layout">
          <div className="col-12 col-xl-9">
            <Breadcrumbs breadcrumbs={breadcrumbs} />
            <div className="d-flex align-items-center gap-1 mb-4">
              <h1 className="fs-3 fw-bold lh-sm mb-0 text-body-emphasis">
                {ipo.lname} IPO
              </h1>
              <InfoPopover description={description} />
            </div>
            {/* Summary */}
            <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">IPO Details</h2>
            <div className="border rounded-0 mb-3">
              <div className="row g-0">
                <div className="col-xl-6 col-6 border-end">
                  <div className="d-flex flex-md-row flex-column justify-content-between p-3 border-bottom">
                    <span className="text-body-emphasis">Price Band</span>
                    <strong>
                      {formatIpoPriceBand(
                        ipo.APPNMONEY1 ?? ipo.ISSUEPRICE,
                        ipo.IssuePri2 ?? ipo.APPNMONEY2,
                      )}
                    </strong>
                  </div>

                  <div className="d-flex flex-md-row flex-column justify-content-between p-3 border-bottom">
                    <span className="text-body-emphasis">Issue Price</span>
                    <strong>{formatIpoNumber(ipo.ISSUEPRICE, "", "₹")}</strong>
                  </div>

                  <div className="d-flex flex-md-row flex-column justify-content-between p-3 border-bottom">
                    <span className="text-body-emphasis">Issue Size</span>
                    <strong>{formatIpoNumber(ipo.publiss1, " Cr", "₹")}</strong>
                  </div>

                  <div className="d-flex flex-md-row flex-column justify-content-between p-3 border-bottom">
                    <span className="text-body-emphasis">Face Value</span>
                    <strong>{formatIpoNumber(ipo.ParValue, "", "₹")}</strong>
                  </div>

                  <div className="d-flex flex-md-row flex-column justify-content-between p-3 border-bottom">
                    <span className="text-body-emphasis">Lot Size</span>
                    <strong>
                      {formatIpoNumber(ipo.MIN_APPLN, " Shares", "")}
                    </strong>
                  </div>

                  <div className="d-flex flex-md-row flex-column justify-content-between p-3">
                    <span className="text-body-emphasis">Lot Multiple</span>
                    <strong>
                      {formatIpoNumber(ipo.MULTIPLES, " Shares", "")}
                    </strong>
                  </div>
                </div>

                <div className="col-xl-6 col-6">
                  <div className="d-flex flex-md-row flex-column justify-content-between p-3 border-bottom">
                    <span className="text-body-emphasis">Open Date</span>
                    <strong>{formatIpoDate(ipo.OPENDATE)}</strong>
                  </div>

                  <div className="d-flex flex-md-row flex-column justify-content-between p-3 border-bottom">
                    <span className="text-body-emphasis">Close Date</span>
                    <strong>{formatIpoDate(ipo.CLOSDATE)}</strong>
                  </div>

                  <div className="d-flex flex-md-row flex-column justify-content-between p-3 border-bottom">
                    <span className="text-body-emphasis">Total Equity</span>
                    <strong>{formatIpoNumber(ipo.TOT_EQTY, " Cr", "")}</strong>
                  </div>

                  <div className="d-flex flex-md-row flex-column justify-content-between p-3 border-bottom">
                    <span className="text-body-emphasis">Project Cost</span>
                    <strong>{formatIpoNumber(ipo.PROJCOST, " Cr", "₹")}</strong>
                  </div>

                  <div className="d-flex flex-md-row flex-column justify-content-between p-3 border-bottom">
                    <span className="text-body-emphasis">Company Code</span>
                    <strong>
                      {hasIpoValue(ipo.CO_CODE) ? ipo.CO_CODE : NOT_ANNOUNCED}
                    </strong>
                  </div>

                  <div className="d-flex flex-md-row flex-column justify-content-between p-3">
                    <span className="text-body-emphasis">Allotment Price</span>
                    <strong>
                      {formatIpoPriceBand(ipo.ALOTMONEY1, ipo.ALOTMONEY2)}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* About IPO */}
            {ipo.object && (
              <div className="mb-3">
                <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
                  About the IPO
                </h2>

                <div className="border rounded-0 p-3">
                  <p
                    className="text-body-emphasis mb-0"
                    style={{
                      whiteSpace: "pre-line",
                      //  lineHeight: "1.5",
                    }}
                  >
                    {ipo.object}
                  </p>
                </div>
              </div>
            )}

            {/* Company */}
            <div>
              <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
                Company Information
              </h2>

              <div className="border rounded-0">
                {[
                  ["Registered Address", address || NOT_ANNOUNCED],
                  ["Phone", hasIpoValue(ipo.tel1) ? ipo.tel1 : NOT_ANNOUNCED],
                  ["Email", hasIpoValue(ipo.email) ? ipo.email : NOT_ANNOUNCED],
                  [
                    "Website",
                    website ? (
                      <a href={website} target="_blank" rel="noreferrer">
                        {ipo.internet}
                      </a>
                    ) : (
                      NOT_ANNOUNCED
                    ),
                  ],
                ].map(([label, value], index) => (
                  <div
                    key={label}
                    className={`row g-0 p-3 ${
                      index !== 3 ? "border-bottom" : ""
                    }`}
                  >
                    <div className="col-xl-4 text-body-emphasis">{label}</div>

                    <div className="col-xl-8 fw-semibold">{value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        <StickySidebar as="aside" className="col-12 col-xl-3">
          <div className="mb-3">
            <Suspense fallback={<MarketPredictionCardFallback />}>
              <MarketPredictionCard predictionPromise={marketPredictionsPromise} />
            </Suspense>
          </div>
            <CommonSidebar ariaLabel="IPO related market links" excludeGroups={["Index Composition", "News", "Download Historical Data", "Screener"]} titleOverrides={{ "Market Today": "Investor Tools" }} showPortfolioPromo />
        </StickySidebar>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

function getIpoAddressParts(ipo) {
  const get = (...keys) =>
    keys
      .flatMap((key) => [
        ipo[key],
        ipo[key.toLowerCase()],
        ipo[key.toUpperCase()],
      ])
      .find(hasIpoValue);
  const directStreet = [get("regadd1"), get("regadd2")]
    .filter(hasIpoValue)
    .map((value) => String(value).trim())
    .join(", ");
  const rawAddress = get("registeredAddress", "regaddress", "reg_address");
  const combinedAddress =
    (typeof rawAddress === "string" && rawAddress.trim()) || directStreet;
  const addressTokens = String(combinedAddress || "")
    .split(/[,;\n]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const postalCode =
    get("regpin", "postalCode", "postal_code") ??
    String(combinedAddress || "").match(/\b\d{6}\b/)?.[0];
  const normalizedPostalCode = hasIpoValue(postalCode)
    ? String(postalCode).trim()
    : undefined;
  const postalTokenIndex = normalizedPostalCode
    ? addressTokens.findIndex((part) => part.includes(normalizedPostalCode))
    : -1;
  const hasAddressSuffix = postalTokenIndex >= 2;
  const suffixStart = hasAddressSuffix ? postalTokenIndex - 2 : addressTokens.length;
  const inferredStreet = hasAddressSuffix
    ? addressTokens.slice(0, suffixStart).join(", ")
    : combinedAddress;

  return {
    streetAddress: directStreet || inferredStreet || undefined,
    addressLocality:
      get("regdist", "addressLocality") ||
      (hasAddressSuffix ? addressTokens[postalTokenIndex - 2] : undefined),
    addressRegion:
      get("regstate", "addressRegion") ||
      (hasAddressSuffix ? addressTokens[postalTokenIndex - 1] : undefined),
    postalCode: normalizedPostalCode,
  };
}

function getIpoOrganizationImage(ipo) {
  const candidate = [
    "logo",
    "logoUrl",
    "companyLogo",
    "company_logo",
    "image",
    "imageUrl",
    "image_url",
  ]
    .flatMap((key) => [
      ipo[key],
      ipo[key.toLowerCase()],
      ipo[key.toUpperCase()],
    ])
    .find(hasIpoValue);

  if (!candidate) return `${siteUrl}/images/brand/favicon-192x192.png`;

  const value = String(candidate).trim();
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/")) return `${siteUrl}${value}`;
  return `${siteUrl}/${value}`;
}

function MarketPredictionCardFallback() {
  return (
    <section className="overflow-hidden rounded-3 border bg-body" aria-label="Market prediction">
      <header className="px-3 py-3 text-white" style={{ backgroundColor: "#102344" }}>
        <h2 className="h6 fw-bold mb-0">Market prediction</h2>
      </header>
      <p className="small text-secondary p-3 mb-0">Loading predictions…</p>
    </section>
  );
}

async function getIpoSynopsisBySlug(slug) {
  const listings = await Promise.all([
    getIpoListing("OpenIssues/-/-/200"),
    getIpoListing("forthcomingipo/-/-/200"),
    getIpoListing("ClosedIssues/-/-/250/-/-"),
  ]);
  const match = listings
    .flat()
    .find((item) => getIpoSlug(getIpoCompanyName(item)) === slug);
  const coCode = Number(match?.CO_CODE);

  if (!Number.isFinite(coCode)) return null;

  return getIpoSynopsis(coCode);
}

function normalizeWebsite(value) {
  if (!hasIpoValue(value)) return null;
  try {
    const text = String(value).trim();
    const url = new URL(
      /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`,
    );
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
