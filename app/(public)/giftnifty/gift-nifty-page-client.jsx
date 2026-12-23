"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, use, useState } from "react";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { TopIndexPerformers } from "../../../components/common/top-index-performers";
import { MarketPredictionCard } from "../../../components/common/market-prediction-card";
import { StickySidebar } from "../../../components/common/sticky-sidebar";
import { IntradayTradersCard } from "../../../components/common/intraday-traders-card";
import { CommonTable } from "../../../components/CommonTable";
import InfoPopover from "../../../components/InfoPopover";
import LeadForm from "../../../components/LeadForm";
import { indexCompanyLists } from "../../../lib/routes";
import { getBreadcrumbs } from "../../../lib/page-data";
import { giftNiftyFaqItems as faqItems } from "./gift-nifty-faqs";
import banner from "./geojit-banner.module.css";

const giftLogo = "/images/markets/gift-nifty/gift-nifty";
const dhanLogo = "/images/partners/dhan";
const breadcrumbs = getBreadcrumbs("/giftnifty");

export default function GiftNiftyPageClient({
  quotePromise,
  futurePromise,
  indicesPromise,
  predictionPromise,
  marketPredictionsPromise,
  marketPulse,
  description,
}) {
  return (
    <main className="gift-nifty-page">
      <BootstrapPageShell>
        <div className="row g-3 align-items-start seo-layout fii-dii-page">
          <div className="col-xl-9">
            <GeojitBanner />
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-1 mb-2">
              <Breadcrumbs breadcrumbs={breadcrumbs} className="gift-breadcrumbs" />
              <div className="d-flex align-items-center gap-2">
                <img
                  src={`${dhanLogo}-60.webp`}
                  srcSet={`${dhanLogo}-60.webp 1x, ${dhanLogo}-120.webp 2x, ${dhanLogo}.webp 3x`}
                  style={{ aspectRatio: "320 / 95" }}
                  width="60"
                  height="16"
                  alt="Dhan Logo"
                  className="img-fluid"
                  loading="lazy"
                  decoding="async"
                />
                <Link
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  href="https://dhan.co/indices/gift-nifty-chart/?utm_source=equitypandit&utm_medium=referral"
                  className="btn btn-light btn-sm border-warning px-2 py-1"
                  aria-label="Open GIFT Nifty chart on Dhan"
                >
                  <i className="fa-solid fa-chart-column" aria-hidden="true" />
                </Link>
                <Link
                  className="btn btn-sm btn-warning"
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  href="https://dhan.co/indices/gift-nifty-share-price/?utm_source=equitypandit&utm_medium=referral"
                >
                  Analyse
                </Link>
              </div>
            </div>

            <div className="mb-3">
              <div className="row g-2">
                <div className="col-md-6">
                  <section className="gift-quote border rounded-3">
                    <div className="d-flex align-items-center gap-1 px-3 pt-2">
                      <h1 className="fs-5 fw-bold mb-0 text-body-emphasis">
                        GIFT NIFTY <span className="fw-normal">LIVE</span>
                      </h1>
                      <InfoPopover description={description} className="text-secondary lh-1" />
                    </div>
                    <Suspense fallback={<GiftQuote />}>
                      <GiftQuote quotePromise={quotePromise} />
                    </Suspense>
                  </section>
                </div>
                <div className="col-md-6">
                  <Suspense fallback={<NiftyFutures />}>
                    <NiftyFutures futurePromise={futurePromise} />
                  </Suspense>
                </div>
              </div>
              <p className="gift-outlook d-flex flex-wrap align-items-baseline column-gap-2 row-gap-1 fw-bold my-2 px-2 py-2 rounded-3 text-body-emphasis">
                <Suspense
                  fallback={
                    <i role="status">
                      Loading the Nifty opening estimate…
                    </i>
                  }
                >
                  <PredictionMessage predictionPromise={predictionPromise} />
                </Suspense>
                <a
                  href="https://launch.equitypandit.in/platform.php?sr=giftnifty"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fst-italic text-decoration-underline"
                >
                  Click here to get index options recommendations daily.
                </a>
              </p>
              <Suspense fallback={<IndianIndices />}>
                <IndianIndices indicesPromise={indicesPromise} />
              </Suspense>

              <article className="mt-3">
                <GiftNiftyArticle />
              </article>

              <LeadForm source="giftNIFTY" page="giftnifty" />
            </div>
          </div>

          <StickySidebar as="aside" className="col-12 col-xl-3">
            <div className="d-grid gap-3">
              <TopIndexPerformers />
              <IntradayTradersCard />
              {marketPulse}
              <Suspense fallback={<MarketPredictionCardFallback />}>
                <MarketPredictionCard predictionPromise={marketPredictionsPromise} />
              </Suspense>
            </div>
          </StickySidebar>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

function GeojitBanner() {
  return (
    <a
      href="https://fliplink.geojit.com/d/zq3od0doOB"
      target="_blank"
      rel="sponsored noopener noreferrer"
      className={`${banner.link} d-flex align-items-center justify-content-center w-100 mb-2`}
    >
      <Image
        src="/images/partners/geojit-fno.jpg"
        alt="Geojit advertisement. Open an account for unlimited F&O trades for one month at ₹1,500. Terms and market risks apply."
        width={970}
        height={460}
        priority
        unoptimized
        className="w-100 h-auto border rounded-0"
      />
    </a>
  );
}

function MarketPredictionCardFallback() {
  return (
    <section className="rounded-3 border bg-body p-3" aria-busy="true">
      <h2 className="h6 fw-bold mb-0">Market Prediction</h2>
      <p className="small text-secondary mb-0 mt-2" role="status">
        Loading prediction…
      </p>
    </section>
  );
}

function GiftQuote({ quotePromise }) {
  const gift = quotePromise ? use(quotePromise) : null;
  if (quotePromise && !gift) return <NoDataMessage title="No GIFT Nifty data found" />;

  return (
    <QuoteDetails
      loading={!quotePromise}
      price={gift?.Price}
      change={gift?.PriceDiff}
      percent={gift?.PerChange}
      updatedAt={gift?.TradeTime}
      high={gift?.DayHigh}
      low={gift?.DayLow}
      open={gift?.DayOpen}
      previous={gift?.PrevPrice}
    />
  );
}

function PredictionMessage({ predictionPromise }) {
  const prediction = use(predictionPromise);
  if (!prediction) return null;

  return (
    <span>
      {prediction.text}{" "}
      <strong className={prediction.className}>{prediction.value}</strong>
      {prediction.suffix}
    </span>
  );
}

function NiftyFutures({ futurePromise }) {
  const future = futurePromise ? use(futurePromise) : null;

  return (
    <section className="gift-quote border rounded-3">
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-1 px-3 pt-2">
        <h2 className="fs-5 fw-bold mb-0 text-body-emphasis">Nifty 50 Futures</h2>
        {future?.EXPDATE && (
          <span className="small text-secondary">
            Expiry {formatApiDate(future.EXPDATE, { dateOnly: true })}
          </span>
        )}
      </div>
      {futurePromise && !future ? (
        <NoDataMessage title="No Nifty futures data found" />
      ) : (
        <QuoteDetails
          loading={!futurePromise}
          price={future?.LTP}
          change={future?.FaOdiff}
          percent={future?.FaOchange}
          updatedAt={future?.UPDTIME}
          high={future?.HIGHPRICE}
          low={future?.LOWPRICE}
          open={future?.OPENPRICE}
          previous={future?.PrevLtp}
        />
      )}
    </section>
  );
}

function QuoteDetails({
  loading,
  price,
  change,
  percent,
  updatedAt,
  high,
  low,
  open,
  previous,
}) {
  return (
    <>
      <div className="d-flex flex-wrap align-items-baseline column-gap-2 px-3 mt-1">
        <span className="fs-2 fw-bold lh-sm text-body-emphasis">{formatPrice(price)}</span>
        <span className={`gift-change ${getChangeClass(change)}`}>
          {formatChange(change, percent)}
        </span>
      </div>
      <p className="small text-secondary px-3 mb-2">
        {loading ? (
          <span role="status">Loading price…</span>
        ) : updatedAt ? (
          <>
            Updated <time dateTime={toIsoDate(updatedAt)}>{formatApiDate(updatedAt)}</time> IST
          </>
        ) : (
          "Update time unavailable"
        )}
      </p>
      <dl className="gift-metrics border-top mt-auto mb-0">
        <Metric label="High" value={high} className="text-success" />
        <Metric label="Low" value={low} className="text-danger" />
        <Metric label="Open" value={open} />
        <Metric label="Prev. close" value={previous} />
      </dl>
    </>
  );
}

function Metric({ label, value, className = "text-body-emphasis" }) {
  return (
    <div>
      <dt className="small fw-normal text-secondary">{label}</dt>
      <dd className={`mb-0 fw-semibold ${className}`}>{formatPrice(value)}</dd>
    </div>
  );
}

function IndianIndices({ indicesPromise }) {
  const quotes = indicesPromise ? use(indicesPromise) : {};
  return (
    <section className="mt-3" aria-busy={!indicesPromise}>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h2 className="fs-5 fw-bold mb-0 text-body-emphasis">Indian Indices</h2>
        <Link href="/indices" prefetch={false} className="small fw-semibold text-decoration-none">
          View all indices <i className="fa-solid fa-arrow-right" aria-hidden="true" />
        </Link>
      </div>
      <div className="table-responsive border rounded-3">
        <table
          className="table gift-indices align-middle text-end mb-0"
          aria-label="Indian stock index prices and daily changes"
        >
          <thead>
            <tr>
              <th scope="col" className="text-start">Index</th>
              <th scope="col">Last price</th>
              <th scope="col">Change (pts / %)</th>
              <th scope="col" className="d-none d-md-table-cell">High</th>
              <th scope="col" className="d-none d-md-table-cell">Low</th>
              <th scope="col" className="d-none d-md-table-cell">Open</th>
              <th scope="col" className="d-none d-sm-table-cell">Prev. close</th>
            </tr>
          </thead>
          <tbody>
            {indexCompanyLists.map(({ coCode, indexPath, name }) => {
              const quote = quotes[coCode];
              return (
                <tr key={coCode}>
                  <th scope="row" className="text-start">
                    <Link href={indexPath} prefetch={false} className="text-decoration-none">
                      {name}
                    </Link>
                  </th>
                  <td className="fw-semibold">
                    {indicesPromise && quote?.last == null ? "Unavailable" : formatPrice(quote?.last)}
                  </td>
                  <td className={getChangeClass(quote?.change)}>
                    {formatChange(quote?.change, quote?.percent)}
                  </td>
                  <td className="d-none d-md-table-cell">{formatPrice(quote?.high)}</td>
                  <td className="d-none d-md-table-cell">{formatPrice(quote?.low)}</td>
                  <td className="d-none d-md-table-cell">{formatPrice(quote?.open)}</td>
                  <td className="d-none d-sm-table-cell">{formatPrice(quote?.previousClose)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function NoDataMessage({ title = "No data found" }) {
  return (
    <div className="alert alert-secondary mt-3 mb-0" role="status">
      <strong>{title}</strong>
      <p className="mb-0 small text-secondary">Please check again later.</p>
    </div>
  );
}

function ArticleTable({ columns, rows }) {
  return (
    <CommonTable
      columns={columns.map((column) => ({
        key: column.key,
        title: column.title,
        headerClassName: "px-3 py-2 text-nowrap",
        cellClassName: "px-3 py-2 align-middle",
      }))}
      data={rows.map((row, index) => ({ id: index, ...row }))}
      compactMobile={false}
      containerClassName="my-3 shadow-none border-0 rounded-0"
      containerStyle={{
        // Defer offscreen table layout while keeping all rows in the HTML.
        contentVisibility: "auto",
        containIntrinsicBlockSize: `auto ${(rows.length + 1) * 2.5}rem`,
      }}
      tableClassName="small screener-stock-table"
    />
  );
}

function GiftNiftyArticle() {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  return (
    <>
      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        What is GIFT Nifty?
      </h2>
      <img
        src={`${giftLogo}-173.webp`}
        srcSet={`${giftLogo}-173.webp 1x, ${giftLogo}-300.webp 2x`}
        alt="GIFT Nifty logo"
        width="104"
        height="87"
        className="float-end ms-3 mb-1"
        loading="eager"
        decoding="async"
      />
      <p className="text-body-secondary">
        GIFT Nifty is a USD-denominated futures contract based on India&apos;s
        Nifty 50 index, traded on the NSE International Exchange (NSE IX) at
        GIFT City, Gandhinagar, Gujarat. Launched on July 3, 2023, it replaced
        SGX Nifty and brought offshore Nifty derivatives trading back under
        Indian regulatory control.
      </p>
      <p className="text-body-secondary">
        The contract is settled in US Dollars, operates for approximately 21
        hours a day across two sessions, and is accessible to FPIs, NRIs, EFIs,
        and global institutions. For Indian retail traders, it functions as a
        key pre-market indicator.
      </p>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        GIFT Nifty Full Name & Meaning
      </h2>
      <p className="text-body-secondary">
        GIFT stands for{" "}
        <strong className="text-body-emphasis">
          Gujarat International Finance Tec-City
        </strong>
        , India&apos;s first operational International Financial Services Centre
        in Gandhinagar, Gujarat. NIFTY stands for{" "}
        <strong className="text-body-emphasis">
          National Stock Exchange Fifty
        </strong>
        , referring to India&apos;s top 50 large-cap companies listed on NSE.
      </p>
      <p className="text-body-secondary">
        The name connects offshore Nifty trading with India&apos;s ambition to
        build a global financial hub on home soil instead of relying on
        Singapore or Dubai.
      </p>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        GIFT Nifty Trading Hours and Sessions
      </h2>
      <p className="text-body-secondary">
        GIFT Nifty trades approximately 21 hours a day, Monday to Friday, in two
        sessions.
      </p>
      <ArticleTable
        columns={[
          { key: "session", title: "Session" },
          { key: "timing", title: "Timing (IST)" },
          { key: "covers", title: "What It Covers" },
        ]}
        rows={[
          {
            session: <strong>Session 1</strong>,
            timing: "6:30 AM - 3:40 PM",
            covers: "Asian market opens, Indian market hours, European open",
          },
          {
            session: <strong>Break</strong>,
            timing: "3:40 PM - 4:35 PM",
            covers: "Settlement window",
          },
          {
            session: <strong>Session 2</strong>,
            timing: "4:35 PM - 2:45 AM",
            covers: "European close and full US market hours",
          },
        ]}
      />
      <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
        Why the 6:30 AM Opening Matters
      </h3>
      <p className="text-body-secondary">
        Session 1 opens nearly three hours before NSE at 9:15 AM IST. During
        this window, GIFT Nifty absorbs overnight US market performance, Asian
        cues, USD/INR movement, and crude oil prices. The gap between the
        previous Nifty close and GIFT Nifty around 9:00 AM helps signal whether
        India may open with a gap-up or gap-down.
      </p>
      <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
        Why Session 2 Matters for Global Events
      </h3>
      <p className="text-body-secondary">
        Session 2 overlaps with European close and the full US trading session.
        Events like Federal Reserve decisions, US inflation data, or
        geopolitical developments after Indian market hours are reflected in
        GIFT Nifty before India opens the next morning.
      </p>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        SGX Nifty vs GIFT Nifty - What Changed?
      </h2>
      <p className="text-body-secondary">
        SGX Nifty permanently ceased trading on June 30, 2023. The correct
        current name is GIFT Nifty, traded on NSE International Exchange at GIFT
        City.
      </p>
      <ArticleTable
        columns={[
          { key: "parameter", title: "Parameter" },
          { key: "sgx", title: "SGX Nifty" },
          { key: "gift", title: "GIFT Nifty" },
        ]}
        rows={[
          {
            parameter: "Exchange",
            sgx: "Singapore Exchange",
            gift: "NSE International Exchange",
          },
          {
            parameter: "Location",
            sgx: "Singapore",
            gift: "GIFT City, Gujarat, India",
          },
          { parameter: "Launch", sgx: "September 2000", gift: "July 3, 2023" },
          { parameter: "Ceased", sgx: "June 30, 2023", gift: "Active" },
          { parameter: "Regulator", sgx: "MAS", gift: "IFSCA" },
          {
            parameter: "Trading Hours",
            sgx: "16 hours/day",
            gift: "~21 hours/day",
          },
          { parameter: "Currency", sgx: "USD", gift: "USD" },
          { parameter: "Settlement", sgx: "Cash", gift: "Cash" },
          { parameter: "Underlying Index", sgx: "Nifty 50", gift: "Nifty 50" },
          {
            parameter: "Who Can Trade",
            sgx: "Global investors",
            gift: "FPIs, NRIs, EFIs, and eligible global participants",
          },
        ]}
      />
      <p className="text-body-secondary">
        The underlying product is identical: both track Nifty 50. Only exchange,
        regulator, location, and trading hours changed. The move was a
        structural migration of offshore Nifty liquidity from Singapore to
        India.
      </p>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        GIFT Nifty vs Nifty 50 - Key Differences
      </h2>
      <ArticleTable
        columns={[
          { key: "aspect", title: "Aspect" },
          { key: "gift", title: "GIFT Nifty" },
          { key: "nifty", title: "Nifty 50" },
        ]}
        rows={[
          {
            aspect: "Instrument Type",
            gift: "Futures derivative",
            nifty: "Spot index",
          },
          {
            aspect: "Exchange",
            gift: "NSE IX, GIFT City",
            nifty: "National Stock Exchange, India",
          },
          { aspect: "Currency", gift: "US Dollars", nifty: "Indian Rupees" },
          {
            aspect: "Trading Hours",
            gift: "~21 hours/day",
            nifty: "9:15 AM-3:30 PM IST",
          },
          {
            aspect: "Who Trades",
            gift: "FPIs, NRIs, global institutions",
            nifty: "Indian retail and institutions",
          },
          {
            aspect: "Purpose",
            gift: "Global price discovery and pre-market indicator",
            nifty: "Indian equity benchmark",
          },
          { aspect: "Regulator", gift: "IFSCA", nifty: "SEBI" },
          {
            aspect: "Settlement",
            gift: "Cash-settled in USD",
            nifty: "Index value, not directly settled",
          },
          {
            aspect: "Tax Treatment",
            gift: "IFSC benefits for eligible participants",
            nifty: "Domestic Indian tax rules apply",
          },
        ]}
      />

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        GIFT Nifty Contract Specifications
      </h2>
      <ArticleTable
        columns={[
          { key: "field", title: "Field" },
          { key: "value", title: "Value" },
        ]}
        rows={[
          { field: "Underlying Index", value: "Nifty 50" },
          { field: "Exchange", value: "NSE International Exchange (NSE IX)" },
          { field: "Traded In", value: "US Dollars (USD)" },
          {
            field: "Contract Type",
            value: "Futures and European-style Options",
          },
          { field: "Lot Size", value: "As notified by NSE IX" },
          { field: "Settlement", value: "Cash-settled in USD" },
          { field: "Expiry", value: "Last Tuesday of the expiry month" },
          { field: "Regulator", value: "IFSCA" },
          { field: "Settlement Schedule", value: "T+1" },
          {
            field: "Available Contracts",
            value: "Monthly futures and options contracts",
          },
          { field: "Mark-to-Market", value: "Daily settlement in USD" },
        ]}
      />
      <p className="text-body-secondary">
        Lot sizes and specifications can be revised by NSE IX. Always verify
        current specifications directly with the exchange or your registered
        broker.
      </p>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        Why Was SGX Nifty Shifted to GIFT Nifty?
      </h2>
      <p className="text-body-secondary">
        The migration was rooted in India&apos;s goal to bring offshore price
        discovery for its flagship index within Indian jurisdiction. SGX Nifty
        had become a major offshore liquidity pool, so NSE and SGX eventually
        agreed to the GIFT Connect framework.
      </p>
      <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
        NSE-SGX Dispute and Resolution
      </h3>
      <p className="text-body-secondary">
        NSE wanted more control over India-linked derivative liquidity that was
        being discovered offshore. The eventual resolution allowed international
        investors to keep routing orders efficiently while execution and
        supervision shifted to GIFT City.
      </p>
      <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
        What is GIFT Connect?
      </h3>
      <ul className="text-body-secondary">
        <li>NSE IX handles order matching and trade execution in GIFT City.</li>
        <li>SGX remains a routing gateway for international orders.</li>
        <li>Regulatory oversight and price discovery move to India.</li>
        <li>Settlement is handled through the approved clearing framework.</li>
      </ul>
      <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
        Benefits of the Migration for India
      </h3>
      <ul className="text-body-secondary">
        <li>
          Keeps price discovery for Indian equities within India&apos;s
          jurisdiction.
        </li>
        <li>Strengthens GIFT City as a global financial hub.</li>
        <li>Improves regulatory oversight under IFSCA.</li>
        <li>Offers tax efficiency for eligible foreign investors.</li>
      </ul>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        How GIFT Nifty Affects the Indian Stock Market
      </h2>
      <p className="text-body-secondary">
        GIFT Nifty is the primary signal Indian traders use every morning to
        assess gap-up or gap-down opening conditions before NSE opens. Traders
        compare GIFT Nifty with the previous Nifty 50 close, global indices,
        crude oil, currency moves, and institutional activity.
      </p>
      <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
        Pre-Market Analysis for Retail Traders
      </h3>
      <ul className="text-body-secondary">
        <li>
          Compare GIFT Nifty with the previous Nifty Futures close to estimate
          opening gap.
        </li>
        <li>
          Watch premium or discount against local futures before the Indian
          open.
        </li>
        <li>
          Re-check near 9:00 AM IST because late global moves can change the
          signal.
        </li>
      </ul>
      <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
        Gap-Up and Gap-Down Openings
      </h3>
      <p className="text-body-secondary">
        A higher GIFT Nifty reading usually points to positive opening
        sentiment, while a lower reading warns of possible weakness. The signal
        works best when global markets, currency, and institutional flows are
        pointing in the same direction.
      </p>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        Factors That Affect GIFT Nifty Price
      </h2>
      <ArticleTable
        columns={[
          { key: "factor", title: "Factor" },
          { key: "impact", title: "How It Impacts" },
        ]}
        rows={[
          {
            factor: "US Markets",
            impact:
              "S&P 500 and Nasdaq movement influence overnight sentiment.",
          },
          {
            factor: "Federal Reserve Decisions",
            impact: "Rate decisions can trigger risk-on or risk-off moves.",
          },
          {
            factor: "US Jobs Data / CPI",
            impact: "Inflation and employment data can move futures quickly.",
          },
          {
            factor: "FII Activity",
            impact: "Foreign buying or selling affects broader positioning.",
          },
          {
            factor: "Crude Oil Prices",
            impact: "Rising crude can pressure Indian macro sentiment.",
          },
          {
            factor: "USD/INR Rate",
            impact: "Currency weakness can affect USD-denominated valuations.",
          },
          {
            factor: "Asian Markets",
            impact:
              "Nikkei, Hang Seng, and KOSPI guide early Asian risk appetite.",
          },
          {
            factor: "RBI Policy Decisions",
            impact: "Liquidity and rate decisions affect market direction.",
          },
          {
            factor: "Geopolitical Events",
            impact: "Unexpected global risks can quickly change risk appetite.",
          },
          {
            factor: "Corporate Results",
            impact:
              "Large-cap earnings and guidance affect index-level sentiment.",
          },
        ]}
      />

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        Who Can Trade GIFT Nifty?
      </h2>
      <p className="text-body-secondary">
        GIFT Nifty is available to FPIs, NRIs trading from overseas, EFIs, and
        global institutions.
      </p>
      <ul className="text-body-secondary">
        <li>
          Foreign Portfolio Investors registered for India-linked derivatives
          exposure.
        </li>
        <li>Non-Resident Indians using eligible overseas routes.</li>
        <li>Eligible Foreign Investors and global institutional desks.</li>
        <li>
          Members and clients approved to trade through IFSC-registered brokers.
        </li>
      </ul>
      <p className="text-body-secondary">
        Indian resident retail investors are not permitted to trade GIFT Nifty
        directly under current RBI/FEMA regulations, but they can use the live
        data as a pre-market indicator.
      </p>
      <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
        How to Trade GIFT Nifty For Eligible Investors
      </h3>
      <ol className="text-body-secondary">
        <li>Choose an IFSC-registered broker authorised for NSE IX.</li>
        <li>Open a trading account and complete KYC.</li>
        <li>Fund the account in USD or eligible foreign currency.</li>
        <li>Select the GIFT Nifty contract on the platform.</li>
        <li>
          Place, monitor, square off, or roll over positions before expiry.
        </li>
      </ol>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        Tax Benefits of Trading GIFT Nifty
      </h2>
      <ul className="text-body-secondary">
        <li>Zero Securities Transaction Tax for eligible participants.</li>
        <li>Zero Commodities Transaction Tax.</li>
        <li>Zero Stamp Duty.</li>
        <li>Zero Capital Gains Tax for eligible foreign entities.</li>
        <li>Zero GST on brokerage for eligible IFSC transactions.</li>
      </ul>
      <p className="text-body-secondary">
        These exemptions make GIFT Nifty more cost-efficient for eligible
        foreign participants. Domestic Indian investors do not qualify for these
        IFSC exemptions.
      </p>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        How Reliable is GIFT Nifty as a Market Indicator?
      </h2>
      <p className="text-body-secondary">
        GIFT Nifty is a reliable pre-market indicator for Nifty 50, but it is
        not infallible.
      </p>
      <p className="text-body-emphasis">
        <strong>When it is highly reliable:</strong>
      </p>
      <ul className="text-body-secondary">
        <li>Overnight global events are clear and significant.</li>
        <li>Asian markets are aligned in the same direction.</li>
        <li>FII positioning supports the signal.</li>
      </ul>
      <p className="text-body-emphasis">
        <strong>When it can mislead:</strong>
      </p>
      <ul className="text-body-secondary">
        <li>
          Thin volumes during late-night Session 2 can cause short-term
          distortions.
        </li>
        <li>
          Domestic news between 9:00 AM and 9:15 AM can override overnight
          signals.
        </li>
        <li>Strong DII activity at open can reverse an early gap signal.</li>
      </ul>
      <p className="text-body-secondary">
        <strong className="text-body-emphasis">
          Rule of thumb for traders:
        </strong>{" "}
        Treat GIFT Nifty as the first cue, then confirm it with US market close,
        Asian indices, USD/INR, crude oil, and pre-open domestic news.
      </p>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        GIFT Nifty Monthly Turnover & Growth
      </h2>
      <p className="text-body-secondary">
        Since launch in July 2023, GIFT Nifty has seen rising institutional
        participation.
      </p>
      <ul className="text-body-secondary">
        <li>
          <strong className="text-body-emphasis">July 3, 2023:</strong>{" "}
          First-day turnover exceeded $1.2 billion.
        </li>
        <li>
          <strong className="text-body-emphasis">May 2025:</strong> Monthly
          turnover crossed $102.35 billion.
        </li>
        <li>
          <strong className="text-body-emphasis">October 2025:</strong> Monthly
          turnover reached approximately $106.22 billion.
        </li>
      </ul>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        International Indices to Track Alongside GIFT Nifty
      </h2>
      <ArticleTable
        columns={[
          { key: "index", title: "Index" },
          { key: "country", title: "Country" },
          { key: "relevance", title: "Relevance to GIFT Nifty" },
        ]}
        rows={[
          {
            index: "S&P 500",
            country: "USA",
            relevance: "Strongest global correlation",
          },
          {
            index: "Nasdaq 100",
            country: "USA",
            relevance: "Technology sentiment driver",
          },
          {
            index: "Dow Jones",
            country: "USA",
            relevance: "Industrial and macro sentiment",
          },
          {
            index: "Nikkei 225",
            country: "Japan",
            relevance: "Largest Asian session signal",
          },
          {
            index: "Hang Seng",
            country: "Hong Kong",
            relevance: "China exposure and Asian risk appetite",
          },
          {
            index: "KOSPI",
            country: "South Korea",
            relevance: "Asian technology and export indicator",
          },
          {
            index: "FTSE 100",
            country: "UK",
            relevance: "European open sentiment",
          },
          {
            index: "WTI/Brent Crude Oil",
            country: "Global",
            relevance: "Direct India macro driver",
          },
        ]}
      />

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        Frequently Asked Questions (FAQs) About GIFT Nifty
      </h2>
      <div
        className="accordion accordion-flush"
        style={{
          contentVisibility: "auto",
          containIntrinsicBlockSize: `auto ${faqItems.length * 3.5 + 6}rem`,
        }}
      >
        {faqItems.map(([question, answer], index) => (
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
            {/* Every answer stays in the HTML so search engines can read it;
                closed ones are hidden by Bootstrap's .collapse */}
            <div
              className={`accordion-collapse collapse${
                openFaqIndex === index ? " show" : ""
              }`}
            >
              <p className="accordion-body mb-0 text-body-secondary">
                {answer}
              </p>
            </div>
          </div>
        ))}
      </div>
      <p className="text-body-secondary">
        <em>
          Data on this page is provided for informational purposes only. GIFT
          Nifty live prices may be delayed. All trading decisions should be made
          after independent research.
        </em>
      </p>
    </>
  );
}

const priceFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatPrice(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  const amount = Number(value);

  return Number.isFinite(amount) ? priceFormatter.format(amount) : "-";
}

function formatChange(diff, percent) {
  if (diff == null || diff === "") return "-";
  const amount = Number(diff);
  const change = Number(percent);
  const prefix = amount > 0 ? "+" : "";
  const percentPrefix = change > 0 ? "+" : "";

  const points = `${prefix}${formatPrice(amount)}`;
  if (percent == null || percent === "" || !Number.isFinite(change)) return points;
  return `${points} (${percentPrefix}${change.toFixed(2)}%)`;
}

function getChangeClass(value) {
  const amount = Number(value);

  if (amount > 0) return "text-success";
  if (amount < 0) return "text-danger";
  return "text-muted";
}

function formatApiDate(value, options = {}) {
  const date = parseApiDate(value);

  if (!date) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    ...(options.dateOnly
      ? {}
      : { hour: "2-digit", minute: "2-digit", hour12: true }),
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function toIsoDate(value) {
  return parseApiDate(value)?.toISOString();
}

function parseApiDate(value) {
  if (!value) return null;
  const match = String(value).match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i,
  );

  if (match) {
    const [, month, day, year, hour, minute, second = "00", meridiem] = match;
    const hour24 =
      meridiem.toUpperCase() === "PM"
        ? (Number(hour) % 12) + 12
        : Number(hour) % 12;
    const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T${String(hour24).padStart(2, "0")}:${minute}:${second}+05:30`;
    const parsed = new Date(iso);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
