"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, use, useTransition } from "react";
import { RotateCw } from "lucide-react";
import styles from "./nifty-quotes.module.css";

export function NiftyQuotes({
  market,
  quotePromise,
  futurePromise,
  predictionPromise,
  showMarketPrediction = true,
}) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();

  return (
    <>
      <div className="d-flex flex-column flex-md-row align-items-start justify-content-between gap-3 gap-md-4 mb-3">
        <div>
          <div className="d-flex align-items-baseline mb-1">
            <h1
              className={`${styles.quoteSize} fw-bold mb-0 text-body-emphasis`}
            >
              {market} NIFTY <span className="fw-normal">LIVE</span>
            </h1>
            <button
              type="button"
              className="btn btn-link px-2 py-1 border-0 lh-1"
              aria-label={`Refresh ${market} Nifty prices`}
              disabled={refreshing}
              onClick={() => startTransition(() => router.refresh())}
            >
              {refreshing ? (
                <span
                  className="spinner-border spinner-border-sm"
                  aria-hidden="true"
                />
              ) : (
                <RotateCw
                  className="align-baseline"
                  size={16}
                  strokeWidth={2.75}
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
          <Suspense fallback={<LivePrice />}>
            <LivePrice market={market} quotePromise={quotePromise} />
          </Suspense>
        </div>

        <div className="bg-body border border-light-subtle rounded-3 p-2 px-3 d-flex justify-content-center align-items-center gap-2">
          <Image
            src="/images/partners/dhan.webp"
            style={{ height: "auto", aspectRatio: "320 / 95" }}
            width="60"
            height="18"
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

      {(showMarketPrediction || market === "SGX") && (
        <p
          className={`${styles.outlook} fs-5 fw-bold mt-3 mb-2 text-body-emphasis`}
        >
          <Suspense
            fallback={
              <i role="status">
                Loading GIFT Nifty and Nifty futures prices to estimate where
                Nifty may open in the next trading session…
              </i>
            }
          >
            <PredictionMessage
              market={market}
              quotePromise={quotePromise}
              predictionPromise={predictionPromise}
            />
          </Suspense>
        </p>
      )}
      <Suspense fallback={<QuotePerformance />}>
        <QuotePerformance quotePromise={quotePromise} />
      </Suspense>
      {futurePromise && (
        <Suspense fallback={<NiftyFutures />}>
          <NiftyFutures futurePromise={futurePromise} />
        </Suspense>
      )}
    </>
  );
}

// The fallback renders the same rows with dashes. A resolved null means
// the provider returned no quote, so show the original no-data state.
function LivePrice({ market, quotePromise }) {
  const quote = quotePromise ? use(quotePromise) : null;
  if (quotePromise && !quote) {
    return <NoDataMessage title={`No ${market} Nifty data found`} />;
  }

  return (
    <>
      <h2 className="mt-3 mb-0">
        <QuotePrice
          primary
          price={quote?.Price}
          diff={quote?.PriceDiff}
          percent={quote?.PerChange}
          loading={!quote}
        />
      </h2>
      <QuoteUpdatedAt updatedAt={quote?.TradeTime} loading={!quote} />
    </>
  );
}

function QuotePrice({ price, diff, percent, loading, primary = false }) {
  return (
    <span
      className={`d-flex flex-wrap align-items-baseline ${primary ? "gap-1" : "gap-2"}`}
    >
      <span
        className={`${primary ? styles.quoteSize : "fs-3"} fw-bold lh-1 text-body-emphasis`}
      >
        {formatPrice(price)}
      </span>
      {!loading && (
        <span className={`${getChangeClass(diff)} fs-6 fw-normal lh-base`}>
          {formatChange(diff, percent)}
        </span>
      )}
    </span>
  );
}

function QuoteUpdatedAt({ updatedAt, loading, className = "mt-1" }) {
  return (
    <p className={`small ${className} mb-0 text-secondary`}>
      {loading ? (
        <span role="status">Loading live price…</span>
      ) : (
        <>
          Last Updated At:{" "}
          <time dateTime={toIsoDate(updatedAt)}>
            {formatApiDate(updatedAt)}
          </time>
        </>
      )}
    </p>
  );
}

function QuotePerformance({ quotePromise }) {
  const quote = quotePromise ? use(quotePromise) : null;
  if (quotePromise && !quote) return null;

  return (
    <section className="mb-2">
      <h2 className="fs-6 fw-bold mt-3 mb-2 text-body-emphasis">Performance</h2>
      <QuoteMetrics
        high={quote?.DayHigh}
        low={quote?.DayLow}
        open={quote?.DayOpen}
        previous={quote?.PrevPrice}
      />
    </section>
  );
}

function PredictionMessage({ market, quotePromise, predictionPromise }) {
  if (market === "GIFT") {
    const quote = quotePromise ? use(quotePromise) : null;

    return (
      <i>
        GIFT NIFTY is currently trading at {formatPrice(quote?.Price)}.
        <br />
        <a
          href="https://launch.equitypandit.in/platform.php?sr=giftnifty"
          target="_blank"
          rel="noopener noreferrer"
          className="link-primary text-decoration-underline"
        >
          Click here to get index options recommendations daily.
        </a>
      </i>
    );
  }

  if (market === "SGX") {
    const quote = quotePromise ? use(quotePromise) : null;

    return (
      <i>
        SGXNIFTY is currently trading at {formatPrice(quote?.Price)}.
        <br />
        <a
          href="https://equitypandit.in/services/multibagger?sr=sgxnifty"
          target="_blank"
          rel="noopener noreferrer"
          className="link-primary text-decoration-underline"
        >
          Click here to get multibagger stocks recommendations
        </a>
      </i>
    );
  }

  const prediction = use(predictionPromise);
  if (!prediction) return null;

  return (
    <i>
      {prediction.text}{" "}
      {prediction.value ? (
        <strong className={prediction.className}>{prediction.value}</strong>
      ) : null}
      {prediction.suffix}{" "}
      <br />
      <a
        href={`https://launch.equitypandit.in/platform.php?sr=${market.toLowerCase()}nifty`}
        target="_blank"
        rel="noopener noreferrer"
        className="link-primary text-decoration-underline"
      >
        Click here to get live index options trades daily.
      </a>
    </i>
  );
}

function NiftyFutures({ futurePromise }) {
  const future = futurePromise ? use(futurePromise) : null;

  return (
    <section className="my-3">
      <div className="">
      <div className="d-flex flex-wrap align-items-baseline gap-1 mb-2">
        <h2 className="fs-5 fw-bold lh-sm mb-0 text-body-emphasis">
            Nifty 50 Futures
          </h2>
        <span className="small text-body-emphasis ms-1">
          Expiry ({formatApiDate(future?.EXPDATE, { dateOnly: true })})
          </span>
        </div>
     

      {futurePromise && !future ? (
        <NoDataMessage title="No Nifty futures data found" />
      ) : (
        <>
          <div className="mb-2">
            <QuotePrice
              price={future?.LTP}
              diff={future?.FaOdiff}
              percent={future?.FaOchange}
              loading={!future}
            />
            <QuoteUpdatedAt updatedAt={future?.UPDTIME} loading={!future} className="mt-3" />
          </div>
          <QuoteMetrics
            high={future?.HIGHPRICE}
            low={future?.LOWPRICE}
            open={future?.OPENPRICE}
            previous={future?.PrevLtp}
          />
        </>
      )}
     </div>
    </section>
  );
}

function QuoteMetrics({ high, low, open, previous }) {
  return (
    <div className="row g-2">
      <Metric
        label="Today's High"
        value={formatPrice(high)}
        className="text-success"
      />
      <Metric
        label="Today's Low"
        value={formatPrice(low)}
        className="text-danger"
      />
      <Metric label="Today's Open" value={formatPrice(open)} />
      <Metric label="Previous Close" value={formatPrice(previous)} />
    </div>
  );
}

function Metric({ label, value, className = "text-body-emphasis" }) {
  return (
    <div className="col-md-3 col-6">
      <div className="h-100 px-0 py-1">
        <p className="small text-secondary mb-0">{label}</p>
        <span className={`${className} fw-semibold`}>{value}</span>
      </div>
    </div>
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

function formatPrice(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  const amount = Number(value);

  return Number.isFinite(amount)
    ? new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amount)
    : "-";
}

function formatChange(diff, percent) {
  const amount = Number(diff);
  const change = Number(percent);
  const prefix = amount > 0 ? "+" : "";
  const percentPrefix = change > 0 ? "+" : "";

  return `${prefix}${formatPrice(amount)} (${percentPrefix}${Number.isFinite(change) ? change.toFixed(2) : "0.00"}%)`;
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
  return parseApiDate(value)?.toISOString() || new Date().toISOString();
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
