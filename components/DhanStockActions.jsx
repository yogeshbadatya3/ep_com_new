export default function DhanStockActions() {
  const compareStocksUrl =
    "https://dhan.co/stocks/compare/?utm_source=equitypandit&utm_medium=referral";

  const liveMarketUrl =
    "https://dhan.co/stock-market-live/?utm_source=equitypandit&utm_medium=referral";

  return (
    <div className="d-flex flex-wrap gap-2 border py-1 px-2 align-items-center justify-content-center rounded-0 w-100">
      <a
        href={compareStocksUrl}
        target="_blank"
        rel="nofollow noopener noreferrer"
        className="btn btn-sm btn-outline-success"
        aria-label="Compare Stocks on Dhan"
      >
        Compare Stocks
      </a>

      <a
        href={liveMarketUrl}
        target="_blank"
        rel="nofollow noopener noreferrer"
        className="btn btn-sm btn-outline-success"
        aria-label="Live Market on Dhan"
      >
        Live Market
      </a>

      <small className="text-nowrap">
        Explore On&nbsp;
        <img
          src="/images/partners/dhan.webp"
          width="80"
          height="24"
          alt="Dhan Logo"
          className="img-fluid align-middle"
          loading="lazy"
          decoding="async"
        />
      </small>
    </div>
  );
}
