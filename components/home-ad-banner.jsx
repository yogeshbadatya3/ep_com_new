import { IdtLink } from "./idt-link";

// Controls both the New Year banners and the floating offer button.
export const SHOW_IDT_OFFER = false;

export function HomeAdBanner({ format, placement }) {
  if (!SHOW_IDT_OFFER) return null;

  return (
    <IdtLink
      type="banner"
      placement={placement}
      className={`home-ad-banner home-ad-banner--${format} d-block min-w-0 overflow-hidden text-center mb-3 ${format === "wide" ? "mt-3" : ""}`}
      aria-label="Happy New Year 2027. Grab the offer for 50% off an IDT subscription."
    >
      <span
        className="home-ad-banner__layout position-absolute d-grid align-items-center text-nowrap"
        aria-hidden="true"
      >
        <span className="home-ad-banner__greeting">
          Happy New Year <strong>2027</strong>
        </span>
        <span className="home-ad-banner__brand fw-bold">
          IDT <em className="fw-normal">by EquityPandit</em>
        </span>
        <strong className="home-ad-banner__discount">50% OFF</strong>
        <span className="home-ad-banner__product">On IDT Subscription</span>
        <span className="home-ad-banner__cta fw-bold text-uppercase">Grab Offer</span>
      </span>
    </IdtLink>
  );
}
