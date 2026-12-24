export default function DhanIndexActions() {
  const nifty50Url =
    "https://dhan.co/indices/nifty-50-share-price/?utm_source=equitypandit&utm_medium=referral";

  const sensexUrl =
    "https://dhan.co/indices/bse-sensex-share-price/?utm_source=equitypandit&utm_medium=referral";

  return (
    <div className="rounded-3 px-3 py-2 d-flex flex-wrap align-items-center gap-2 bg-body">
      {/* "Explore On" and the Dhan logo, on the same line as the buttons */}
      <div className="d-flex align-items-center gap-1 flex-shrink-0">
        <small className="fw-normal text-body-emphasis text-nowrap">
          Explore On
        </small>
        <img
          src="/images/partners/dhan-60.webp"
          srcSet="/images/partners/dhan-60.webp 1x, /images/partners/dhan-120.webp 2x, /images/partners/dhan.webp 3x"
          alt="Dhan"
          width="64"
          height="19"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Both buttons on the same line */}
      <div className="d-flex gap-2 flex-grow-1">
        <a
          href={nifty50Url}
          target="_blank"
          rel="nofollow noopener noreferrer"
          className="btn btn-sm flex-fill text-center text-nowrap  btn-warning"
          aria-label="Explore NIFTY 50 on Dhan"
        >
          NIFTY 50
        </a>

        <a
          href={sensexUrl}
          target="_blank"
          rel="nofollow noopener noreferrer"
          className="btn btn-sm flex-fill text-center text-nowrap  btn-warning"
          aria-label="Explore SENSEX on Dhan"
        >
          SENSEX
        </a>
      </div>
    </div>
  );
}
