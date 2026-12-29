import Image from "next/image";
import { getDhanScrip } from "../lib/services/partners";

function getHistoricalDhanUrl(redirectLink) {
  if (!redirectLink) {
    return null;
  }

  try {
    const url = new URL(redirectLink);
    url.pathname = url.pathname.replace(/-share-price\/?$/, "-historical-price/");
    return url.toString();
  } catch {
    return null;
  }
}

function getDhanChartUrl(redirectLink) {
  if (!redirectLink) {
    return null;
  }

  try {
    const url = new URL(redirectLink);

    url.pathname = url.pathname.replace(/-share-price\/?$/, "-chart/");

    return url.toString();
  } catch {
    return null;
  }
}

export default async function DhanActions({ isin, variant = "stock" }) {
  const result = await getDhanScrip(isin);

  const sharePriceUrl = result?.data?.[0]?.redirect_link ?? null;
  const dhanHistoricalUrl = getHistoricalDhanUrl(sharePriceUrl);
  const dhanChartUrl = getDhanChartUrl(sharePriceUrl);

  if (variant === "weekly-outlook") {
    if (!sharePriceUrl && !dhanChartUrl) {
      return null;
    }

    return (
      <div className="d-inline-flex flex-wrap gap-1 border py-1 px-2 align-items-center rounded-3 bg-body">
        <small className="text-nowrap">Analyse On</small>
        <DhanLogo />
        {sharePriceUrl ? (
          <a
            target="_blank"
            rel="nofollow noopener noreferrer"
            href={sharePriceUrl}
            className="btn btn-sm btn-outline-success"
            data-isin={isin}
            aria-label="Trade Now on Dhan"
          >
            Trade Now
          </a>
        ) : null}
        {dhanChartUrl ? (
          <a
            target="_blank"
            rel="nofollow noopener noreferrer"
            href={dhanChartUrl}
            className="btn btn-sm btn-light border px-2 py-1"
            data-isin={isin}
            aria-label="Candlestick Chart on Dhan"
            title="Candlestick Chart on Dhan"
          >
            <i className="fa-solid fa-chart-column" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    );
  }

  if (variant === "historical") {
    if (!dhanHistoricalUrl) {
      return null;
    }

    return (
      <div className="d-inline-flex flex-wrap gap-1 border py-1 px-2 align-items-center rounded-3 bg-body">
        <small className="text-nowrap">Explore On</small>
        <DhanLogo />
        <a
          target="_blank"
          rel="nofollow noopener noreferrer"
          href={dhanHistoricalUrl}
          className="btn btn-sm btn-outline-success"
          data-isin={isin}
          aria-label="Trade Now on Dhan"
        >
          Trade Now
        </a>
      </div>
    );
  }

  if (!sharePriceUrl && !dhanChartUrl) {
    return (
      <div className="d-inline-flex flex-wrap gap-1 border py-1 px-2 align-items-center rounded-3 bg-body">
        <small className="text-nowrap">Explore On</small>
        <DhanLogo />
      </div>
    );
  }

  return (
    <div className="d-inline-flex flex-wrap gap-1 border py-1 px-2 align-items-center rounded-3 bg-body">
      <small className="text-nowrap">Explore On</small>
      <DhanLogo />
      {dhanChartUrl ? (
        <a
          target="_blank"
          rel="nofollow noopener noreferrer"
          href={dhanChartUrl}
          className="btn btn-sm btn-light border px-2 py-1"
          data-isin={isin}
          aria-label="Candlestick Chart on Dhan"
          title="Candlestick Chart on Dhan"
        >
          <i className="fa-solid fa-chart-column" aria-hidden="true" />
        </a>
      ) : null}

      {sharePriceUrl ? (
        <a
          target="_blank"
          rel="nofollow noopener noreferrer"
          href={sharePriceUrl}
          className="btn btn-sm btn-success"
          data-isin={isin}
          aria-label="Buy this stock on Dhan"
        >
          Buy
        </a>
      ) : null}

      {sharePriceUrl ? (
        <a
          target="_blank"
          rel="nofollow noopener noreferrer"
          href={sharePriceUrl}
          className="btn btn-sm btn-danger"
          data-isin={isin}
          aria-label="Sell this stock on Dhan"
        >
          Sell
        </a>
      ) : null}
    </div>
  );
}

function DhanLogo() {
  return (
    <Image
      src="/images/partners/dhan.webp"
      width={52}
      height={15}
      alt="Dhan Logo"
      className="img-fluid"
      loading="lazy"
      decoding="async"
    />
  );
}
