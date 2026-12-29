"use client";

import Link from "next/link";
import { Suspense, use, useState } from "react";
import { NiftyQuotes } from "../../../components/common/nifty-quotes";
import styles from "../../../components/common/nifty-quotes.module.css";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { HomeAdBanner } from "../../../components/home-ad-banner";
import { TopIndexPerformers } from "../../../components/common/top-index-performers";
import { IntradayTradersCard } from "../../../components/common/intraday-traders-card";
import { MarketPredictionCard } from "../../../components/common/market-prediction-card";
import { StickySidebar } from "../../../components/common/sticky-sidebar";
import { getBreadcrumbs } from "../../../lib/page-data";
import { sgxNiftyFaqItems as faqs } from "./sgx-nifty-faqs";

const sgxLogo = "/images/markets/sgx-nifty/sgx-nifty";
const breadcrumbs = getBreadcrumbs("/sgxnifty");

export default function SgxNiftyPageClient({
  quotePromise,
  predictionPromise,
  showMarketPrediction,
  marketPredictionsPromise,
  marketPulse,
}) {
  return (
    <main className={`sgx-page ${styles.page}`}>
      <BootstrapPageShell header={<HomeAdBanner format="billboard" />}>
        <div className="row g-4 align-items-start seo-layout fii-dii-page">
          <div className="col-xl-9">
            <Breadcrumbs breadcrumbs={breadcrumbs} />

            <div className={`${styles.content} mb-3`}>
              <NiftyQuotes
                market="SGX"
                quotePromise={quotePromise}
                predictionPromise={predictionPromise}
                showMarketPrediction={showMarketPrediction}
              />

              <HomeAdBanner format="leaderboard" />
              <SgxArticle quotePromise={quotePromise} />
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
        Loading prediction...
      </p>
    </section>
  );
}

function ArticlePrice({ quotePromise }) {
  const sgx = use(quotePromise);
  const tradeTime = sgx ? formatApiDate(sgx.TradeTime).label : "-";
  return <>SGX Nifty Live price is {formatNumber(sgx?.Price)} as on {tradeTime}</>;
}

function SgxArticle({ quotePromise }) {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  return (
    <>
      <article className="mt-4">
        <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
          Everything about SGX Nifty
        </h2>
        <figure className="text-center mt-3">
          <img
            className="rounded-3 img-fluid"
            decoding="async"
            loading="eager"
            fetchPriority="high"
            src={`${sgxLogo}-186.webp`}
            srcSet={`${sgxLogo}-186.webp 1x, ${sgxLogo}-372.webp 2x, ${sgxLogo}.webp 3x`}
            style={{ aspectRatio: "542 / 320" }}
            alt="SGX Nifty logo"
            width={186}
            height={109}
          />
          <figcaption>SGX Nifty</figcaption>
        </figure>

        <h3 className="fs-4 fw-bold mt-4 mb-3 text-body-emphasis">
          SGX Nifty Guide
        </h3>
        <ul className="mb-4 text-body-secondary lh-base">
          <li>Introduction</li>
          <li>What is the current price of SGX Nifty?</li>
          <li>What are the Timings of SGX Nifty?</li>
          <li>How Does SGX Nifty Function?</li>
          <li>Can SGX Nifty Predict Market Trends?</li>
        </ul>

        <h3 className="fs-4 fw-bold mt-4 mb-3 text-body-emphasis">
          SGX Nifty Introduction
        </h3>
        <p className="text-body-secondary">
          The contract was an offshore derivative tracking India's Nifty 50,
          traded on the Singapore Exchange (SGX). It allowed global investors,
          including FIIs, to trade index futures without direct exposure to
          Indian markets. As a futures-based instrument, it provided an
          efficient gateway to India's stock market for international traders.
        </p>

        <h3 className="fs-4 fw-bold mt-4 mb-3 text-body-emphasis">
          What is the current price of SGX Nifty?
        </h3>
        <p className="text-body-secondary">
          <Suspense fallback="Loading the latest SGX Nifty price and update time…">
            <ArticlePrice quotePromise={quotePromise} />
          </Suspense>
        </p>

        <h3 className="fs-4 fw-bold mt-4 mb-3 text-body-emphasis">
          What are the Timings of SGX Nifty?
        </h3>
        <p className="text-body-secondary">
          It traded for 21 hours daily, from 6:30 AM to 3:40 PM and 4:35
          PM to 2:45 AM. This long trading window overlapped with markets in
          Europe, Asia, and the Americas, allowing global investors to react to
          economic trends. It also helped traders plan hedging strategies with
          real-time market data.
        </p>

        <div className="my-4">
          <HomeAdBanner format="wide" />
        </div>

        <h3 className="fs-4 fw-bold mt-4 mb-3 text-body-emphasis">
          How Does SGX Nifty Function?
        </h3>
        <p className="text-body-secondary">
          The contract helped traders gauge the Indian market's opening trend
          because it moved in line with the domestic benchmark. Since the
          Singapore market opened earlier, it offered an early indication of
          sentiment. Economic ties between the countries made this an
          informative reference for traders and financial institutions before
          the Indian market opened.
        </p>

        <h3 className="fs-4 fw-bold mt-4 mb-3 text-body-emphasis">
          Can SGX Nifty Predict Market Trends?
        </h3>
        <p className="text-body-secondary">
          Indian traders once checked the contract before the local market
          opened. Its movement gave an early indication of the benchmark's
          likely direction. They could then review expert analysis, consult
          financial advisers, or follow updates through calls, online
          platforms, and SMS alerts.
        </p>
        <p className="text-body-secondary">
          You can also check{" "}
          <Link href="/prediction" className="text-primary fw-semibold">
            Market Prediction
          </Link>{" "}
          and share price analysis on Equitypandit. We are showing the current
          data for the former SGX contract. It has since moved to{" "}
          <Link className="text-primary fw-semibold" href="/giftnifty">
            GIFT Nifty
          </Link>
          , get the latest data here, from the Indian market.
        </p>
      </article>

      <section>
        <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
          Frequently Asked Questions (FAQs)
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
                    setOpenFaqIndex((currentIndex) =>
                      currentIndex === index ? -1 : index,
                    )
                  }
                  aria-expanded={openFaqIndex === index}
                >
                  {question}
                </button>
              </h3>
              {/* Every answer stays in the HTML so search engines can read
                  it; closed ones are hidden by Bootstrap's .collapse */}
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
      </section>
    </>
  );
}

function formatNumber(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  const number = Number(value);
  if (!Number.isFinite(number)) return "-";
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(number);
}

function formatApiDate(value, options = {}) {
  const parsed = parseApiDate(value);
  const dateOptions = options.dateOnly
    ? {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }
    : {
        month: "short",
        day: "2-digit",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      };

  if (!parsed) {
    return {
      label: new Intl.DateTimeFormat("en-US", {
        ...dateOptions,
        timeZone: "Asia/Kolkata",
      }).format(new Date()),
      iso: new Date().toISOString(),
    };
  }

  return {
    label: new Intl.DateTimeFormat("en-US", {
      ...dateOptions,
      timeZone: "Asia/Kolkata",
    }).format(parsed),
    iso: parsed.toISOString(),
  };
}

function parseApiDate(value) {
  if (!value) return null;
  const match = String(value).match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i,
  );
  if (!match) return null;
  const [, month, day, year, rawHour, minute, second = "0", meridiem] = match;
  let hour = Number(rawHour);

  if (meridiem.toUpperCase() === "PM" && hour !== 12) hour += 12;
  if (meridiem.toUpperCase() === "AM" && hour === 12) hour = 0;

  // Trade times are IST; read them as IST whatever the server's or the
  // browser's time zone, so the server and client give the same <time>.
  const pad = (part) => String(part).padStart(2, "0");
  const date = new Date(
    `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${minute}:${pad(second)}+05:30`,
  );

  return Number.isNaN(date.getTime()) ? null : date;
}
