"use client";

import Link from "next/link";
import { Suspense, use, useState } from "react";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { TopIndexPerformers } from "../../../components/common/top-index-performers";
import { IntradayTradersCard } from "../../../components/common/intraday-traders-card";
import { MarketPredictionCard } from "../../../components/common/market-prediction-card";
import { StickySidebar } from "../../../components/common/sticky-sidebar";
import InfoPopover from "../../../components/InfoPopover";
import { getBreadcrumbs } from "../../../lib/page-data";
import LeadForm from "../../../components/LeadForm";
import { sgxNiftyFaqItems as faqs } from "./sgx-nifty-faqs";

const sgxLogo = "/images/markets/sgx-nifty/sgx-nifty";
const dhanLogo = "/images/partners/dhan";
const breadcrumbs = getBreadcrumbs("/sgxnifty");

export default function SgxNiftyPageClient({
  quotePromise,
  predictionPromise,
  showMarketPrediction,
  marketPredictionsPromise,
  marketPulse,
  description,
}) {
  return (
    <main className="sgx-page">
      <BootstrapPageShell>
        <div className="row g-4 align-items-start seo-layout fii-dii-page">
          <div className="col-xl-9">
            <Breadcrumbs breadcrumbs={breadcrumbs} />

            <div className="mb-3">
              <div className="d-flex flex-column flex-md-row align-items-start justify-content-between gap-3 gap-md-4 mb-3">
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <h1 className="fs-3 fw-bold lh-sm mb-1 text-body-emphasis">
                      SGX NIFTY <span className="fw-normal">LIVE</span>
                    </h1>
                    <InfoPopover description={description} />
                  </div>
                  <Suspense fallback={<QuotePrice />}>
                    <QuotePrice quotePromise={quotePromise} />
                  </Suspense>
                </div>

                <div className="bg-body border border-light-subtle rounded-3 p-2 px-3 d-flex justify-content-center align-items-center gap-2">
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
                    className="btn btn-light btn-sm border-warning px-2 py-1"
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    href="https://dhan.co/indices/gift-nifty-chart/?utm_source=equitypandit&utm_medium=referral"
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

              <Suspense fallback={<QuotePerformance />}>
                <QuotePerformance quotePromise={quotePromise} />
              </Suspense>
              <Suspense
                fallback={<Futures showMarketPrediction={showMarketPrediction} />}
              >
                <Futures
                  predictionPromise={predictionPromise}
                  showMarketPrediction={showMarketPrediction}
                />
              </Suspense>

              <SgxArticle quotePromise={quotePromise} />

              <LeadForm source="SGXNIFTY" page="sgxnifty" />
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

// Reuse the quote rows for the loading state so the article stays in place.
// A resolved null is a missing quote, distinct from a pending request.
function QuotePrice({ quotePromise }) {
  const sgx = quotePromise ? use(quotePromise) : null;
  if (quotePromise && !sgx) return null;

  const tradeTime = sgx ? formatApiDate(sgx.TradeTime) : null;
  return (
    <>
      <div className="d-flex flex-wrap align-items-end gap-2">
        <span className="fs-2 fw-bold lh-1 text-body-emphasis">
          {formatNumber(sgx?.Price)}
        </span>
        {sgx && (
          <span className={`${getChangeClass(sgx.PriceDiff)} fs-6`}>
            {formatChange(sgx.PriceDiff, sgx.PerChange)}
          </span>
        )}
      </div>
      <p className="d-flex align-items-center gap-1 mt-1 mb-0 text-secondary small">
        {tradeTime ? (
          <>
            Last Updated At:{" "}
            <time dateTime={tradeTime.iso}>{tradeTime.label}</time>
          </>
        ) : (
          <span role="status">Loading live price…</span>
        )}
      </p>
    </>
  );
}

function QuotePerformance({ quotePromise }) {
  const sgx = quotePromise ? use(quotePromise) : null;
  if (quotePromise && !sgx) {
    return <NoDataMessage title="No SGX Nifty data found" />;
  }

  return (
    <section className="border rounded-3 p-3 mb-3">
      <h2 className="fs-6 fw-bold mb-2 text-body-emphasis">Performance</h2>
      <div className="row g-2">
        <Metric
          label="Today's High"
          value={formatNumber(sgx?.DayHigh)}
          className="text-success"
        />
        <Metric
          label="Today's Low"
          value={formatNumber(sgx?.DayLow)}
          className="text-danger"
        />
        <Metric label="Today's Open" value={formatNumber(sgx?.DayOpen)} />
        <Metric label="Previous Close" value={formatNumber(sgx?.PrevPrice)} />
      </div>
    </section>
  );
}

function Futures({ predictionPromise, showMarketPrediction }) {
  const prediction = predictionPromise ? use(predictionPromise) : null;
  if (predictionPromise && !prediction?.future) {
    return <NoDataMessage title="No Nifty futures data found" />;
  }

  return (
    <>
      {showMarketPrediction && <PredictionMessage prediction={prediction} />}
      <NiftyFutureBlock future={prediction?.future} />
    </>
  );
}

function PredictionMessage({ prediction }) {
  if (!prediction) {
    return (
      <p className="h2 fs-5 fw-semibold my-3 p-3 rounded-3 text-secondary">
        <i>
          Checking GIFT Nifty and Nifty futures for the next trading session’s
          opening outlook…
        </i>
      </p>
    );
  }

  // A sentence, not a section title: <p> styled as a heading
  return (
    <p
      className={`h2 fs-5 fw-semibold my-3 p-3 rounded-3 text-body-emphasis ${
        prediction.className === "text-danger"
          ? "bg-danger bg-opacity-10"
          : prediction.className === "text-success"
            ? "bg-success bg-opacity-10"
            : ""
      }`}
    >
      <i>
        {prediction.text}{" "}
        {prediction.value ? (
          <strong className={prediction.className}>{prediction.value}</strong>
        ) : null}
        {prediction.suffix}
      </i>
    </p>
  );
}

function Metric({ label, value, className = "text-body-emphasis" }) {
  return (
    <div className="col-md-3 col-6">
      <div className="h-100 rounded-3 bg-secondary bg-opacity-10 px-3 py-2">
        <p className="small text-secondary mb-0">{label}</p>
        <span className={`${className} fw-semibold`}>{value}</span>
      </div>
    </div>
  );
}

function NiftyFutureBlock({ future }) {
  const data = future ?? {};
  const expiry = future ? formatApiDate(data.EXPDATE, { dateOnly: true }) : null;
  const updated = future ? formatApiDate(data.UPDTIME) : null;

  return (
    <section className="border rounded-3 p-3 mb-3">
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-1">
        <h2 className="fs-6 fw-bold mb-0 text-body-emphasis">
          Nifty 50 Futures
        </h2>
        <span className="badge rounded-3 bg-secondary bg-opacity-10 text-body-emphasis fw-normal">
          Expiry {expiry?.label ?? "-"}
        </span>
      </div>
      <div className="d-flex align-items-baseline gap-2 flex-wrap">
        <p className="h3 text-body-emphasis mb-0 fs-2 fw-bold">
          {formatNumber(data.LTP)}
        </p>
        <p className={`${getChangeClass(data.FaOdiff)} mb-0 small fw-semibold`}>
          {future ? formatChange(data.FaOdiff, data.FaOchange) : "-"}
        </p>
      </div>
      <p className="d-block mt-1 mb-2 small text-secondary">
        Last Updated at{" "}
        <time dateTime={updated?.iso}>{updated?.label ?? "-"}</time>
      </p>
      <div className="row g-2">
        <Metric
          label="Today's High"
          value={formatNumber(data.HIGHPRICE)}
          className="text-success"
        />
        <Metric
          label="Today's Low"
          value={formatNumber(data.LOWPRICE)}
          className="text-danger"
        />
        <Metric label="Today's Open" value={formatNumber(data.OPENPRICE)} />
        <Metric label="Previous Close" value={formatNumber(data.PrevLtp)} />
      </div>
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
          SGX Nifty is a key offshore derivative of India's CNX Nifty, traded on
          the Singapore Exchange (SGX). It allows global investors, including
          FIIs, to track and trade Nifty Futures without direct exposure to
          Indian markets. As a futures-based instrument, SGX Nifty provides an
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
          SGX Nifty trades for 21 hours daily, from 6:30 AM to 3:40 PM and 4:35
          PM to 2:45 AM. This long trading window overlaps with markets in
          Europe, Asia, and the Americas, allowing global investors to react to
          economic trends. It also helps traders plan hedging strategies with
          real-time market data.
        </p>

        <h3 className="fs-4 fw-bold mt-4 mb-3 text-body-emphasis">
          How Does SGX Nifty Function?
        </h3>
        <p className="text-body-secondary">
          SGX Nifty helps predict the Indian stock market's opening trend as it
          moves in line with NSE Nifty. Since the Singapore market opens about
          two hours earlier, it provides an early indication of market
          sentiment. Both countries share economic ties, making SGX Nifty a
          useful tool for traders and financial institutions to anticipate Nifty
          movements and give trading recommendations before the Indian market
          opens.
        </p>

        <h3 className="fs-4 fw-bold mt-4 mb-3 text-body-emphasis">
          Can SGX Nifty Predict Market Trends?
        </h3>
        <p className="text-body-secondary">
          Indian traders start their day by checking SGX Nifty, as it trades
          before the Indian market opens. Its live movement gives an early
          indication of Nifty's likely trend. Traders then analyse expert views
          on TV, consult financial advisors, or receive updates via calls,
          online platforms, and SMS alerts for further insights.
        </p>
        <p className="text-body-secondary">
          You can also check{" "}
          <Link href="/prediction" className="text-primary fw-semibold">
            Market Prediction
          </Link>{" "}
          and share price analysis on Equitypandit. We are showing the current
          data for SGX Nifty, however, with the change to{" "}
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

function NoDataMessage({ title = "No data found" }) {
  return (
    <div className="alert alert-secondary mt-3 mb-0" role="status">
      <strong>{title}</strong>
      <p className="mb-0 small text-secondary">Please check again later.</p>
    </div>
  );
}

function formatChange(diff, percent) {
  const diffValue = Number(diff);
  const percentValue = Number(percent);
  const sign = diffValue > 0 ? "+" : "";
  const percentSign = percentValue > 0 ? "+" : "";

  return `${sign}${formatNumber(diffValue)} (${percentSign}${percentValue.toFixed(2)}%)`;
}

function getChangeClass(value) {
  const number = Number(value);
  if (number > 0) return "text-success";
  if (number < 0) return "text-danger";
  return "text-muted";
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
