import { LayoutLink as Link } from "../layout-link";

export function IntradayTradersCard() {
  return (
    <section
      className="rounded-4 p-3 text-white d-none"
      style={{
        background: "linear-gradient(120deg, #0b2a5b 0%, #1266ed 100%)",
      }}
      aria-labelledby="intraday-traders-title"
    >
      <p className="small mb-1">Intraday Traders app</p>
      <h2 id="intraday-traders-title" className="h6 fw-bold mb-2">
        Trading today? Get research calls and market alerts
      </h2>
      <div className="d-flex flex-wrap gap-1 mb-3">
        {[
          "Analyst research",
          "Real-time alerts",
          "Trade levels",
          "Research history",
        ].map((item) => (
          <span
            className="badge rounded-pill text-white fw-normal"
            style={{ backgroundColor: "rgba(255, 255, 255, 0.25)" }}
            key={item}
          >
            {item}
          </span>
        ))}
      </div>
      <Link
        href="https://idt.equitypandit.in"
        className="btn btn-light w-100 fw-bold text-primary"
      >
        Explore the app
      </Link>
    </section>
  );
}
