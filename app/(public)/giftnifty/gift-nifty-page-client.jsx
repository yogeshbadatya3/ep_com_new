"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { NiftyQuotes } from "../../../components/common/nifty-quotes";
import styles from "../../../components/common/nifty-quotes.module.css";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { HomeAdBanner } from "../../../components/home-ad-banner";
import { TopIndexPerformers } from "../../../components/common/top-index-performers";
import { MarketPredictionCard } from "../../../components/common/market-prediction-card";
import { StickySidebar } from "../../../components/common/sticky-sidebar";
import { IntradayTradersCard } from "../../../components/common/intraday-traders-card";
import { CommonTable } from "../../../components/CommonTable";
import { getBreadcrumbs } from "../../../lib/page-data";
import { giftNiftyFaqItems as faqItems } from "./gift-nifty-faqs";

const breadcrumbs = getBreadcrumbs("/giftnifty");

export default function GiftNiftyPageClient({
  quotePromise,
  futurePromise,
  predictionPromise,
  marketPredictionsPromise,
  marketPulse,
}) {
  return (
    <main className={`gift-nifty-page ${styles.page}`}>
      <BootstrapPageShell>
        <div className="row g-4 align-items-start seo-layout fii-dii-page">
          <div className="col-xl-9">
            <Breadcrumbs breadcrumbs={breadcrumbs} />

            <a
              href="https://fliplink.geojit.com/d/zq3od0doOB"
              target="_blank"
              rel="noopener sponsored"
              className="d-block mx-auto mb-3"
              style={{ maxWidth: "970px", width: "100%" }}
            >
              <img
                src="/images/markets/gift-nifty/geojit-970x460.jpg"
                alt="Open a Geojit account for unlimited F&O trades at ₹1,500 for one month. Terms apply."
                width="970"
                height="460"
                className="d-block w-100 h-auto border"
              />
            </a>

            <div className={`${styles.content} mb-3`}>
              <NiftyQuotes
                market="GIFT"
                quotePromise={quotePromise}
                futurePromise={futurePromise}
                predictionPromise={predictionPromise}
              />

              <article className="mt-4">
                <GiftNiftyArticle />
              </article>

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
              <HomeAdBanner format="rectangle" />
            </div>
          </StickySidebar>
        </div>
      </BootstrapPageShell>
    </main>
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

function ArticleTable({ columns, rows }) {
  return (
    <CommonTable
      columns={columns.map((column) => ({
        key: column.key,
        title: column.title,
        headerClassName: "px-3 py-3 text-nowrap",
        cellClassName: "px-3 py-3 align-middle",
      }))}
      data={rows.map((row, index) => ({ id: index, ...row }))}
      compactMobile={false}
      containerClassName="my-3 shadow-none border-0 rounded-0"
      containerStyle={{
        // Defer offscreen table layout while keeping all rows in the HTML.
        contentVisibility: "auto",
        containIntrinsicBlockSize: `auto ${(rows.length + 1) * 3.5}rem`,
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
      <div className="mx-auto text-center">
        <figure>
          <img
            src="/images/markets/gift-nifty/gift-nifty.webp"
            alt="GIFT Nifty logo"
            width="173"
            height="145"
            loading="eager"
            decoding="async"
          />
          <figcaption>GIFT Nifty</figcaption>
        </figure>
      </div>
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
        The contract trades approximately 21 hours a day, Monday to Friday, in
        two sessions.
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
        this window, it absorbs overnight US market performance, Asian
        cues, USD/INR movement, and crude oil prices. The gap between the
        previous index close and its value around 9:00 AM helps signal whether
        India may open higher or lower.
      </p>
      <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
        Why Session 2 Matters for Global Events
      </h3>
      <p className="text-body-secondary">
        Session 2 overlaps with European close and the full US trading session.
        Events like Federal Reserve decisions, US inflation data, or
        geopolitical developments after Indian market hours are reflected in
        its price before India opens the next morning.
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
        The underlying product is identical: both track the same benchmark.
        Only the exchange,
        regulator, location, and trading hours changed. The move was a
        structural migration of offshore derivatives liquidity from Singapore to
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

      <div className="my-4">
        <HomeAdBanner format="wide" />
      </div>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        How GIFT Nifty Affects the Indian Stock Market
      </h2>
      <p className="text-body-secondary">
        The contract is a key signal Indian traders use to assess gap-up or
        gap-down opening conditions before NSE opens. Traders compare its value
        with the previous benchmark close, global indices, crude oil, currency
        moves, and institutional activity.
      </p>
      <p className="text-body-secondary">
        Put the overnight signal in context with the live{" "}
        <Link href="/indices/nifty-50">Nifty 50 index</Link>, today&apos;s{" "}
        <Link href="/market-today">Indian market overview</Link>, and{" "}
        <Link href="/fii-dii-data">FII and DII activity</Link>.
      </p>
      <h3 className="fs-5 fw-bold mt-4 mb-2 text-body-emphasis">
        Pre-Market Analysis for Retail Traders
      </h3>
      <ul className="text-body-secondary">
        <li>
          Compare the contract with the previous domestic futures close to
          estimate the opening gap.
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
        A higher reading usually points to positive opening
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
        It is a useful pre-market indicator for the benchmark, but it is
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
        Treat the contract as the first cue, then confirm it with the US market
        close, Asian indices, USD/INR, crude oil, and pre-open domestic news.
      </p>

      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        GIFT Nifty Monthly Turnover & Growth
      </h2>
      <p className="text-body-secondary">
        Since its launch in July 2023, the contract has seen rising
        institutional participation.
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

      <div className="my-4">
        <HomeAdBanner format="leaderboard" />
      </div>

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
