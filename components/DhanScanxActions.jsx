import Image from "next/image";

export default function DhanScanxActions() {
  const scanxNewsUrl =
    "https://scanx.trade/stock-market-news/?utm_source=equitypandit&utm_medium=referral";

  const dhanLiveMarketUrl =
    "https://dhan.co/stock-market-live/?utm_source=equitypandit&utm_medium=referral";

  return (
    <div className="d-flex flex-wrap gap-1 border py-1 px-2 align-items-center justify-content-center rounded-0">
      <small className="text-nowrap">
        Explore On&nbsp;
        <Image
          src="/images/partners/dhan.webp"
          width={80}
          height={24}
          alt="Dhan Logo"
          className="img-fluid align-middle"
          loading="lazy"
          decoding="async"
        />
      </small>

      <a
        href={scanxNewsUrl}
        target="_blank"
        rel="nofollow noopener noreferrer"
        className="btn btn-sm btn-outline-warning"
        aria-label="Stock Market News on ScanX"
      >
        News Flash
      </a>

      <a
        href={dhanLiveMarketUrl}
        target="_blank"
        rel="nofollow noopener noreferrer"
        className="btn btn-sm btn-warning"
        aria-label="Live Market on Dhan"
      >
        Live Market
      </a>
    </div>
  );
}
