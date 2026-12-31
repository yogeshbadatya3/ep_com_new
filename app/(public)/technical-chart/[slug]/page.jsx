import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, MessagesSquare } from "lucide-react";
import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../../components/breadcrumbs";
import {
  getCompanyBySlug,
  getHistoricalData,
  getHistoricalDataCompanyName,
} from "../../../../lib/services/stocks";
import { createRouteMetadata } from "../../../route-metadata";
import { siteUrl } from "../../../../lib/routes";
import TechnicalChart from "./technical-chart";
import styles from "./technical-chart.module.css";

export const dynamic = "force-dynamic";

const getStock = cache(async (slug) => {
  const company = await getCompanyBySlug(slug);
  const coCode = Number(company?.Co_Code ?? company?.co_code ?? company?.coCode);
  if (!Number.isInteger(coCode) || coCode <= 0) notFound();

  const symbol = String(company.Symbol || company.symbol || slug).trim().toUpperCase();
  return {
    coCode,
    symbol,
    name: getHistoricalDataCompanyName(company).trim() || symbol,
    sector: company.sect_name || company.sectorName,
    bseCode: company.Sc_Code || company.BSECode,
  };
});

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { name, symbol } = await getStock(slug);
  const path = `/technical-chart/${encodeURIComponent(symbol)}`;
  const metadata = createRouteMetadata(path);
  const title = `${name} (${symbol}) Technical Chart`;
  const description = `Explore ${name} candlesticks, trading volume and historical prices across daily, weekly and monthly intervals.`;
  return {
    ...metadata,
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...metadata.openGraph, title, description, url: siteUrl + path },
    twitter: { ...metadata.twitter, title, description },
  };
}

export default async function TechnicalChartPage({ params }) {
  const { slug } = await params;
  const stock = await getStock(slug);
  const quotes = await getHistoricalData(stock.coCode);
  const stockSlug = encodeURIComponent(stock.symbol.toLowerCase());
  const shareUrl = `/share-price/${stockSlug.replaceAll("%26", "&")}`;
  const bseCode = quotes.bse?.Sc_code || stock.bseCode;
  const pageUrl = `${siteUrl}/technical-chart/${encodeURIComponent(stock.symbol)}`;
  const pageTitle = `${stock.name} (${stock.symbol}) Technical Chart`;
  const pageDescription = `Explore ${stock.name} candlesticks, trading volume and historical prices across daily, weekly and monthly intervals.`;
  const breadcrumbId = `${pageUrl}#breadcrumb`;
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      name: pageTitle,
      description: pageDescription,
      url: pageUrl,
      inLanguage: "en-IN",
      isPartOf: { "@id": `${siteUrl}/#website` },
      breadcrumb: { "@id": breadcrumbId },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": breadcrumbId,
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
          name: "Technical Chart",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: stock.symbol,
          item: pageUrl,
        },
      ],
    },
  ];

  return (
    <main className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <BootstrapPageShell>
        <Breadcrumbs breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Technical Chart" },
          { label: stock.symbol },
        ]} />
        <header className={styles.heading}>
          <div>
            <h1 className="fs-3 fw-bold mb-1 text-body-emphasis">{stock.name}</h1>
            <div className={styles.identity}>
              <span>NSE · {stock.symbol}</span>
              {bseCode && <span>BSE · {bseCode}</span>}
              {stock.sector && <span>{stock.sector}</span>}
            </div>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-3">
            <Link href={shareUrl} className="small fw-semibold link-primary">
              Share price <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link href="/ask-the-analyst" className="btn btn-sm btn-outline-primary">
              <MessagesSquare size={16} aria-hidden="true" /> Ask the Analyst
            </Link>
          </div>
        </header>
        <TechnicalChart key={stock.coCode} stock={stock} quotes={quotes} />
        <nav className={styles.related} aria-label="Related market data">
          <Link href={`/historical-data/${stockSlug}`}>{stock.symbol} historical data →</Link>
          <Link href="/giftnifty">GIFT Nifty live →</Link>
        </nav>
      </BootstrapPageShell>
    </main>
  );
}
