import Image from "next/image";

export default function DhanIndexActions() {
  const nifty50Url =
    "https://dhan.co/indices/nifty-50-share-price/?utm_source=equitypandit&utm_medium=referral";

  const sensexUrl =
    "https://dhan.co/indices/bse-sensex-share-price/?utm_source=equitypandit&utm_medium=referral";

  return (
    <div className="rounded-2 border p-2 d-flex flex-column gap-1">
      <div className="d-flex align-items-center gap-1">
        <small className="text-body-emphasis text-nowrap lh-sm">
          Explore On
        </small>
        <Image
          src="/images/partners/dhan.webp"
          alt="Dhan"
          width="64"
          height="19"
          loading="lazy"
          decoding="async"
        />
      </div>

      <div className="d-flex gap-1">
        <a
          href={nifty50Url}
          target="_blank"
          rel="nofollow noopener noreferrer"
          className="btn btn-sm bg-warning text-white fw-semibold flex-fill text-center text-nowrap py-1"
          aria-label="Explore NIFTY 50 on Dhan"
        >
          NIFTY 50
        </a>

        <a
          href={sensexUrl}
          target="_blank"
          rel="nofollow noopener noreferrer"
          className="btn btn-sm bg-warning text-white fw-semibold flex-fill text-center text-nowrap py-1"
          aria-label="Explore SENSEX on Dhan"
        >
          SENSEX
        </a>
      </div>
    </div>
  );
}
