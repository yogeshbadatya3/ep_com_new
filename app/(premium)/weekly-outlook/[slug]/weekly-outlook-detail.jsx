import Link from "next/link";
import { ZoneCandlestickChart } from "../../../(public)/share-price/[slug]/stock-zone-chart";
// import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { BootstrapPageShellXl } from "../../../../components/bootstrap-page-shell-xl";
import { Breadcrumbs } from "../../../../components/breadcrumbs";
import { CommonSidebar } from "../../../../components/common/common-sidebar";
import { StickySidebar } from "../../../../components/common/sticky-sidebar";
import DhanActions from "../../../../components/DhanActions";
import { getBreadcrumbs } from "../../../../lib/page-data";
import {
  formatOutlookDate,
  formatOutlookNumber,
} from "../../../../lib/weekly-outlook";

const quickLinks = [
  ["Quarterly Results", "quarterly_results"],
  ["Profit & Loss", "profit_loss"],
  ["Balance Sheet", "balance_sheet"],
  ["Cash Flow", "cash_flow"],
  ["MF Holdings", "funds_holding"],
  ["Technical Analysis", "technicals"],
];

export function WeeklyOutlookDetail({ outlook }) {
  const { stock, week, ohlc, levels, chartRows } = outlook;
  const start = formatOutlookDate(week.articleMonday);
  const end = formatOutlookDate(week.articleFriday);
  const pageBreadcrumbs = getBreadcrumbs(`/weekly-outlook/${stock.slug}`);
  const dhanIsin =
    stock?.ISIN ?? stock?.Isin ?? stock?.isin ?? stock?.ISIN_Code ?? "";

  return (
    <main className="route-main">
      <BootstrapPageShellXl>
        <div className="row g-4 align-items-start">
          <article className="col-xl-9">
            <div className="d-flex flex-column flex-md-row justify-content-between gap-2 mb-3">
              <div className="min-w-0">
                <Breadcrumbs breadcrumbs={pageBreadcrumbs} />
              </div>

              <div className="flex-shrink-0">
                <DhanActions isin={dhanIsin} variant="weekly-outlook" />
              </div>
            </div>

            <header className="mb-4">
              <div className="d-flex align-items-center gap-2 mb-1">
                <h1 className="fs-3 fw-bold lh-sm mb-0 text-body-emphasis">
                  {stock.displayName ?? stock.symbol} Outlook for the Week (
                  {start} &ndash; {end})
                </h1>
              </div>
              <p className="small d-flex align-items-center gap-1 mt-1 mb-0 text-muted">
                <small>
                  {/* <i className="fa-solid fa-circle-info" aria-hidden="true" />{" "} */}
                  Last Updated At: {formatOutlookDate(week.calculationFriday)}{" "}
                  04:00 pm
                </small>
              </p>
            </header>

            {!ohlc || !levels ? (
              <div className="alert alert-warning" role="status">
                Weekly market data is temporarily unavailable. Please try again
                shortly.
              </div>
            ) : (
              <OutlookArticle
                stock={stock}
                week={week}
                ohlc={ohlc}
                levels={levels}
                chartRows={chartRows}
              />
            )}
          </article>

          <StickySidebar as="aside" className="col-12 col-xl-3">
            <CommonSidebar ariaLabel={`${stock.name} related market links`} />
          </StickySidebar>
        </div>
      </BootstrapPageShellXl>
    </main>
  );
}

function OutlookArticle({ stock, week, ohlc, levels, chartRows }) {
  const n = formatOutlookNumber;
  const change = ohlc.open ? ((ohlc.close - ohlc.open) / ohlc.open) * 100 : 0;
  const sentiment =
    Math.abs(change) <= 0.25 ? "flat" : change > 0 ? "positive" : "negative";
  const formattedChange = `${change > 0 ? "+" : ""}${n(change)}%`;
  const performanceText =
    sentiment === "positive"
      ? `gaining ${formattedChange}`
      : sentiment === "negative"
        ? `losing ${formattedChange}`
        : `remaining unchanged at ${formattedChange}`;
  const start = formatOutlookDate(week.articleMonday);
  const end = formatOutlookDate(week.articleFriday);
  const rows = [
    ["Resistance 3", levels.resistance3],
    ["Resistance 2", levels.resistance2],
    ["Resistance 1", levels.resistance1],
    ["Support 1", levels.support1],
    ["Support 2", levels.support2],
    ["Support 3", levels.support3],
  ];

  return (
    <div className="fs-6">
      <p className="text-body-emphasis">
        {stock.name} closed the previous week on a {sentiment} note,{" "}
        {performanceText}.
      </p>
      <p className="text-body-emphasis">
        Technically, {stock.name} share price will see immediate support at{" "}
        {n(levels.support1)} and immediate resistance would be seen at{" "}
        {n(levels.resistance1)}.
      </p>

      <div className="border rounded-0 mb-3">
        <ZoneCandlestickChart companyName={stock.name} rows={chartRows} />
      </div>

      <p className="fw-semibold text-body-emphasis">
        <a
          href="/sgxnifty"
          className="text-primary text-decoration-none"
          aria-disabled="SGX Nifty Live Price"
        >
          Check Gift Nifty (SGX Nifty) Live Price to predict the market.
        </a>
      </p>

      <p className="text-body-emphasis">
        If {stock.name} share price closes below immediate support of{" "}
        {n(levels.support1)}, then sharp breakdown can be seen. {stock.name}{" "}
        share price will see major support at {n(levels.support2)} for the week.
      </p>
      <p className="text-body-emphasis">
        On the positive side, immediate resistance will be seen at{" "}
        {n(levels.resistance1)}. Closing above {n(levels.resistance1)},{" "}
        {stock.name} share price will see a sharp breakout. Major resistance for{" "}
        {stock.name} share price will be seen at {n(levels.resistance2)} for the
        week.
      </p>

      <div className="border-top border-bottom py-3 my-3">
        <p className="text-body-emphasis d-block mb-1 fw-bold">
          {stock.name} Quick Links
        </p>

        <div className="d-flex flex-nowrap overflow-x-auto overflow-y-hidden gap-1 hide-scrollbar">
          {quickLinks.map(([label, anchor], index) => (
            <span key={anchor} className="flex-shrink-0 text-nowrap">
              {index ? " | " : ""}
              <Link
                className="link-primary fw-semibold"
                href={`/share-price/${stock.slug}#${anchor}`}
              >
                {label}
              </Link>
            </span>
          ))}
        </div>
      </div>

      <p className="text-body-emphasis">
        Trading range for {stock.name} share price for this week should be
        between {n(levels.support3)} on down side and {n(levels.resistance3)}on
        up side.
      </p>

      <section className="mt-3" aria-label="Previous week performance">
        <p className="text-body-emphasis mb-3">
          <strong className="fw-bold">{stock.name} Previous Week Open:</strong>{" "}
          {n(ohlc.open)}
        </p>
        <p className="text-body-emphasis mb-3">
          <strong className="fw-semibold">
            {stock.name} Previous Week High:
          </strong>{" "}
          {n(ohlc.high)}
        </p>
        <p className="text-body-emphasis mb-3">
          <strong className="fw-semibold">
            {stock.name} Previous Week Low:
          </strong>{" "}
          {n(ohlc.low)}
        </p>
        <p className="text-body-emphasis mb-3">
          <strong className="fw-semibold">
            {stock.name} Previous Week Close:
          </strong>{" "}
          {n(ohlc.close)}
        </p>
        <p className="text-body-emphasis mb-3">
          <strong className="fw-semibold">
            {stock.name} Previous Week Range:
          </strong>{" "}
          {n(ohlc.range)} Points
        </p>
      </section>

      <section className="mt-4" aria-labelledby="levels-heading">
        <h2
          id="levels-heading"
          className="fs-4 fw-bold mb-3 text-body-emphasis"
        >
          {stock.name} share price support and resistance for the week ({start}{" "}
          - {end})
        </h2>
        <div className="table-responsive">
          <table className="table table-bordered table-hover align-middle">
            <caption className="visually-hidden">
              {stock.name} weekly support and resistance levels
            </caption>
            <thead>
              <tr>
                <th scope="col">Level Type</th>
                <th scope="col" className="text-end">
                  Value
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, value]) => (
                <tr key={label}>
                  <td scope="row text-body-emphasis">{label}</td>
                  <td className="text-end text-body-emphasis">{n(value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
