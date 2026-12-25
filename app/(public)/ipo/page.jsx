import { createRouteMetadata } from "../../route-metadata";
import { siteUrl } from "../../../lib/routes";
import {
  getClosedIpos,
  getIpoCompanyName,
  getIpoSlug,
  getOpenIpos,
  getUpcomingIpos,
  getIpoPerformance,
} from "../../../lib/services/ipo";
import { Ipo } from "./ipo";
import { getRobots } from "../../../lib/seo-env.js";
import { getMarketPredictions } from "../../../lib/services/predictions";

// Same title and description as the live www.equitypandit.com/ipo/ page,
// which shows the current year (in India, worked out per request). The title
// is used as is, without the layout's " | EquityPandit".
function getIpoSeo() {
  const year = new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  return {
    pageTitle: `IPO List ${year}: Upcoming IPOs, Dates & Latest Updates`,
    description: `Track IPOs in India with upcoming dates, issue prices, offer details and latest market updates for new public issues.`,
  };
}
const pageUrl = `${siteUrl}/ipo`;
const pageImage = `${siteUrl}/images/brand/favicon-192x192.png`;
const publisherName = "Equitypandit Financial Services Pvt. Ltd.";
const ipoFaqs = [
  {
    question: "What is an IPO?",
    answer:
      "An initial public offering (IPO) is when a company offers its shares to the public for the first time and lists them on a stock exchange.",
  },
  {
    question: "How can I apply for an IPO in India?",
    answer:
      "Eligible investors can apply through a broker or supported bank using the ASBA facility or UPI, during the IPO application window. Check the offer documents and your broker's instructions before applying.",
  },
  {
    question: "What is the difference between an open, upcoming and closed IPO?",
    answer:
      "An open IPO is accepting applications, an upcoming IPO has been announced but its application window has not opened, and a closed IPO has finished accepting applications.",
  },
  {
    question: "How is IPO allotment decided?",
    answer:
      "The registrar completes allotment after the issue closes, following the category-wise rules and allocation process described in the offer documents. A valid application does not guarantee an allotment.",
  },
  {
    question: "What does IPO listing gain or loss mean?",
    answer:
      "It is the difference between a share's listing price and its issue price, often shown as a percentage of the issue price. It describes the listing-day move and does not predict future performance.",
  },
];

export function generateMetadata() {
  const { pageTitle, description } = getIpoSeo();

  return {
    ...createRouteMetadata("/ipo"),
    title: { absolute: pageTitle },
    description,
    keywords: [
      "IPO dashboard",
      "IPOs in India",
      "open IPOs",
      "upcoming IPOs",
      "closed IPOs",
      "Mainboard IPO",
      "SME IPO",
    ],
    authors: [{ name: publisherName }],
    creator: publisherName,
    publisher: publisherName,
    category: "Finance",
    alternates: { ...createRouteMetadata("/ipo").alternates, canonical: "/ipo" },
    openGraph: {
      ...createRouteMetadata("/ipo").openGraph,
      title: pageTitle,
      description,
      url: pageUrl,
      siteName: "EquityPandit",
      type: "website",
      locale: "en_IN",
      images: [{ url: pageImage, width: 192, height: 192, alt: pageTitle }],
    },
    twitter: {
      ...createRouteMetadata("/ipo").twitter,
      title: pageTitle,
      description,
      images: [pageImage],
    },
    robots: getRobots(),
  };
}

export const revalidate = 0;
export const dynamic = "force-dynamic";

export default async function IpoPage() {
  const { pageTitle, description } = getIpoSeo();
  const [openIpos, upcomingIpos, closedIpos, performanceRows] = await Promise.all([
    getOpenIpos(),
    getUpcomingIpos(),
    getClosedIpos(),
    getIpoPerformance(),
  ]);
  const marketPredictionsPromise = getMarketPredictions(undefined, {
    symbols: ["NIFTY", "BANKNIFTY", "SENSEX"],
  }).catch(() => []);
  const allIpos = [...openIpos, ...upcomingIpos, ...closedIpos];
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: pageTitle,
    description,
    inLanguage: "en-IN",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "EquityPandit",
      url: siteUrl,
    },
    publisher: { "@id": `${siteUrl}/#organization` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        { "@type": "ListItem", position: 2, name: "IPO", item: pageUrl },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      name: "Open, upcoming and closed IPOs in India",
      numberOfItems: allIpos.length,
      itemListElement: allIpos.map((item, index) => {
        const companyName = getIpoCompanyName(item);
        return {
          "@type": "ListItem",
          position: index + 1,
          name: `${companyName} IPO`,
          url: `${siteUrl}/ipo/${getIpoSlug(companyName)}`,
        };
      }),
    },
  };
  const faqStructuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: ipoFaqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: {
        "@type": "Answer",
        text: answer,
      },
    })),
  };

  return (
    <main className="ipo-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <Ipo
        openIpos={openIpos}
        upcomingIpos={upcomingIpos}
        closedIpos={closedIpos}
        performanceRows={performanceRows}
        marketPredictionsPromise={marketPredictionsPromise}
        faqs={ipoFaqs}
        description={description}
      />
    </main>
  );
}
