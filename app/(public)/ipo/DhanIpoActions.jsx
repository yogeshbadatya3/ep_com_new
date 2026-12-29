export default function DhanIpoActions() {
  const newListedStocksUrl =
    "https://dhan.co/stocks/market/new-listed-stocks/?utm_source=equitypandit&utm_medium=referral";

  const ipoUrl =
    "https://dhan.co/ipo/?utm_source=equitypandit&utm_medium=referral";

  return (
    <div className="d-flex flex-wrap gap-2 border py-1 px-2 align-items-center justify-content-center rounded-0 w-100">
      <span className="small text-secondary me-1">Explore On</span>

      <img
        src="/images/partners/dhan.webp"
        width="80"
        height="24"
        alt="Dhan"
        className="align-middle"
        loading="lazy"
        decoding="async"
      />

      <a
        href={newListedStocksUrl}
        target="_blank"
        rel="nofollow noopener noreferrer"
        className="btn btn-sm flex-fill text-center text-nowrap btn-outline-warning"
        aria-label="Explore New Listed Stocks on Dhan"
      >
        New Listed Stocks
      </a>

      <a
        href={ipoUrl}
        target="_blank"
        rel="nofollow noopener noreferrer"
        className="btn btn-sm flex-fill text-center text-nowrap btn-warning"
        aria-label="Apply For IPOs on Dhan"
      >
        Apply For IPOs
      </a>
    </div>
  );
}
