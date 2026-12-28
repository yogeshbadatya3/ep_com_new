export function HomeAdBanner({ format }) {
  return (
    <a
      href="/subscription"
      className={`home-ad-banner home-ad-banner--${format} mb-3`}
      aria-label="Happy New Year 2027. Grab the offer for 50% off an IDT subscription."
    >
      <span className="home-ad-banner__layout" aria-hidden="true">
        <span className="home-ad-banner__greeting">
          Happy New Year <strong>2027</strong>
        </span>
        <span className="home-ad-banner__brand">
          IDT <em>by EquityPandit</em>
        </span>
        <strong className="home-ad-banner__discount">50% OFF</strong>
        <span className="home-ad-banner__product">On IDT Subscription</span>
        <span className="home-ad-banner__cta">Grab Offer</span>
      </span>
    </a>
  );
}
