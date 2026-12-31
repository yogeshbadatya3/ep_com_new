import { Suspense } from "react";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { PredictionSidebar } from "./prediction-sidebar";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { StickySidebar } from "../../../components/common/sticky-sidebar";
import { HomeAdBanner } from "../../../components/home-ad-banner";

const INDEX_ORDER = ["SENSEX", "NIFTY", "BANKNIFTY", "FINNIFTY"];

const INDEX_CONFIG = {
  NIFTY: {
    promo: {
      href: "https://equitypandit.in/next-multibagger?sr=PREDICTION-LINK&utm_source=PREDICTION-LINK&utm_medium=EP_Com&utm_campaign=Redirect&utm_id=EP_com&utm_content=Link",
      text: "The multibagger stock for April 2026 will be released soon!",
    },
  },
};

function parseNumber(value) {
  if (value === null || value === undefined || value === "") return NaN;
  if (typeof value === "number") return value;
  const cleaned = String(value)
    .replace(/,/g, "")
    .replace(/[^\d.-]/g, "");
  const num = Number(cleaned);
  return Number.isNaN(num) ? NaN : num;
}

function formatNumber(value) {
  if (value === null || value === undefined || value === "") return "-";

  const num = parseNumber(value);
  if (Number.isNaN(num)) return String(value);

  // Always round to nearest whole number
  const rounded = Math.round(num);

  return rounded.toLocaleString("en-IN");
}

function formatUpdatedAt(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;

  return {
    iso: d.toISOString(),
    label: d.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }),
  };
}

function normalizeIndex(raw) {
  if (!raw) return null;

  const analysis = String(raw.analysis ?? "");
  const isPositive =
    analysis.toLowerCase().includes("positive") ||
    analysis.toLowerCase().includes("bull");

  let support = Array.isArray(raw.support)
    ? raw.support.filter((v) => v !== undefined && v !== null && v !== "")
    : [];
  let resistance = Array.isArray(raw.resistance)
    ? raw.resistance.filter((v) => v !== undefined && v !== null && v !== "")
    : [];

  if ((support.length === 0 || resistance.length === 0) && raw.pivotText) {
    const pivot = String(raw.pivotText);
    const supportMatch = pivot.match(/support[^\d]*([\d.\s\-–]+)/i);
    const resistanceMatch = pivot.match(/resistance[^\d]*([\d.\s\-–]+)/i);
    if (support.length === 0 && supportMatch) {
      support = supportMatch[1]
        .split(/[\s\-–]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (resistance.length === 0 && resistanceMatch) {
      resistance = resistanceMatch[1]
        .split(/[\s\-–]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  return {
    key: String(raw.symbol ?? raw.Symbol ?? raw.indexName ?? "").toUpperCase(),
    price: raw.price ?? raw.ltp ?? raw.close ?? null,
    isPositive,
    analysis: analysis || null,
    stoploss: raw.reversalPoint ?? raw.stoploss ?? null,
    support,
    resistance,
    rangeHigh: raw.endPrice ?? raw.rangeHigh ?? null,
    rangeLow: raw.startPrice ?? raw.rangeLow ?? null,
    updatedAt: raw.updatedAt ?? raw.UpdatedAt ?? raw.updated_at ?? null,
  };
}

function buildIndices(initialData) {
  const records = Array.isArray(initialData)
    ? initialData
    : Array.isArray(initialData?.data)
      ? initialData.data
      : [];

  const flatList = records.reduce((items, record) => {
    if (Array.isArray(record?.dataList)) {
      items.push(...record.dataList);
      return items;
    }

    if (record && (record.price != null || record.analysis || record.support)) {
      items.push(record);
    }

    return items;
  }, []);

  const byKey = new Map(
    flatList.map((item) => [
      String(
        item.symbol ??
          item.Symbol ??
          item.indexName ??
          item.name ??
          item.Name ??
          "",
      ).toUpperCase(),
      item,
    ]),
  );

  return INDEX_ORDER.map((key) => normalizeIndex(byKey.get(key))).filter(
    Boolean,
  );
}

export default function MarketPrediction({ predictions }) {
  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Market Prediction", href: "/prediction" },
  ];

  return (
    <BootstrapPageShell>
      <div className="row g-3 align-items-start">
        <div className="col-12 col-xl-9">
          <div className="d-none d-flex justify-content-between align-items-center mb-2">
            <div className="px-1 mx-1">
              <a
                className="text-decoration-none"
                href="https://www.equitypandit.com/weekly-outlook/"
              >
                <small>Weekly Outlook</small>
              </a>
            </div>{" "}
            |
            <div className="px-1 mx-1">
              <a
                className="text-decoration-none"
                href="https://www.equitypandit.com/fii-dii-data/"
              >
                <small>FII DII Activity</small>
              </a>
            </div>{" "}
            |
            <div className="px-1 mx-1">
              <a
                className="text-decoration-none"
                href="https://www.equitypandit.com/giftnifty/"
                style={{ alignItems: "center", display: "flex" }}
              >
                <img
                  loading="lazy"
                  width="35"
                  height="29"
                  style={{ maxWidth: "35px", marginRight: "5px" }}
                  src="https://www.equitypandit.com/wp-content/uploads/2022/08/gift-nifty-300x251-1.webp"
                  alt="Gift Nifty"
                />{" "}
                <small>Live</small>
              </a>
            </div>
          </div>

          <div>
            <div className="row justify-content-center g-3 d-none">
              <div className="col-md-12">
                <a
                  href="https://stage.ep.equitypandit.com/share-price/sbin"
                  className="text-decoration-none"
                >
                  <div className="alert alert-warning mt-3" role="alert">
                    <div className="d-flex justify-content-between align-items-center gap-2">
                      <p className="mb-0">
                        <i className="fa fa-bell fa-shake text-warning"></i>{" "}
                        <b>New Feature Alert: </b>
                        Ratings for all stocks are now available.{" "}
                        <span className="text-decoration-underline">
                          Check Now
                        </span>
                      </p>
                      <i className="fa fa-chevron-right"></i>
                    </div>
                  </div>
                </a>
              </div>
            </div>
          </div>

          <div className="rounded-3">
            <Breadcrumbs breadcrumbs={breadcrumbs} prefetch={false} />

            <h1 className="fs-3 fw-bold lh-sm text-body-emphasis mb-0">
              Market Prediction
            </h1>
            <Suspense fallback={<PredictionPlaceholder />}>
              <PredictionCards predictions={predictions} />
            </Suspense>
          </div>
        </div>

        <StickySidebar as="aside" className="col-12 col-xl-3">
          <div className="mb-3">
            <HomeAdBanner format="rectangle" />
          </div>
          <PredictionSidebar />
        </StickySidebar>
      </div>
      <div className="mt-4">
        <HomeAdBanner format="leaderboard" placement="footer" />
      </div>
    </BootstrapPageShell>
  );
}

function PredictionPlaceholder() {
  return (
    <div className="min-vh-100 pt-3" aria-busy="true" data-route-loading>
      <span className="visually-hidden" role="status">Loading market predictions…</span>
      <div className="text-secondary" aria-hidden="true">
        <div className="placeholder col-4 mb-4" />
        <div className="placeholder col-12 mb-2" />
        <div className="placeholder col-10 mb-3" />
        <div className="placeholder col-6 mb-3" />
        <div className="rounded-3 bg-body-tertiary py-5" />
      </div>
    </div>
  );
}

async function PredictionCards({ predictions }) {
  const indices = buildIndices(await predictions);
  const updatedAt = formatUpdatedAt(indices.find((idx) => idx.updatedAt)?.updatedAt);

  return (
    <>
      <h2 className="h4 fw-semibold text-body-emphasis mt-3 mb-2">
        Today's Index Outlook
      </h2>
      {updatedAt && (
        <time dateTime={updatedAt.iso} className="small text-secondary">
          Last Updated At: {updatedAt.label}
        </time>
      )}

      {indices.length === 0 && (
        <p className="text-body-secondary mt-3">
          Prediction data is temporarily unavailable. Please check back
          shortly.
        </p>
      )}

      {indices.map((idx, index) => {
        const config = INDEX_CONFIG[idx.key] || {};

        const lowNum = parseNumber(idx.rangeLow);
        const highNum = parseNumber(idx.rangeHigh);
        const hasValidRange =
          Number.isFinite(lowNum) && Number.isFinite(highNum);

        // Left = larger number, Right = smaller number
        const leftValue = hasValidRange
          ? Math.max(lowNum, highNum)
          : idx.rangeHigh;
        const rightValue = hasValidRange
          ? Math.min(lowNum, highNum)
          : idx.rangeLow;

        return (
          <div key={idx.key} className="mb-4 mt-4">
            {index === Math.ceil(indices.length / 2) && (
              <div className="mb-4">
                <HomeAdBanner format="leaderboard" />
              </div>
            )}
            <div className="">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <h3 className="text-danger fs-4 fw-medium mb-0">
                  {idx.key} Prediction
                </h3>
              </div>

              <p className="text-body-emphasis mb-3">
                <b>
                  {idx.key} ({formatNumber(idx.price)})
                </b>{" "}
                {idx.analysis ? (
                  idx.analysis
                ) : (
                  <>
                    {idx.key} is currently in{" "}
                    {idx.isPositive ? "Positive" : "negative"} trend.{" "}
                    {idx.isPositive
                      ? `If you are holding long positions then continue to hold with daily closing stoploss of ${formatNumber(
                          idx.stoploss,
                        )}. Fresh short position can be initiated if ${idx.key} closes below ${formatNumber(
                          idx.stoploss,
                        )} levels.`
                      : `If you are holding short positions then continue to hold with daily closing stoploss of ${formatNumber(
                          idx.stoploss,
                        )}. Fresh long position can be initiated if ${idx.key} closes above ${formatNumber(
                          idx.stoploss,
                        )} levels.`}
                  </>
                )}
              </p>

              {idx.support.length > 0 && (
                <p className="text-body-emphasis mb-2">
                  <b>{idx.key} Support </b>
                  {idx.support.map(formatNumber).join(" - ")}
                </p>
              )}

              {idx.resistance.length > 0 && (
                <p className="text-body-emphasis mb-3">
                  <b>{idx.key} Resistance </b>
                  {idx.resistance.map(formatNumber).join(" - ")}
                </p>
              )}

              {config.promo && (
                <p className="mb-3">
                  <a
                    className="text-primary text-decoration-underline"
                    href={config.promo.href}
                  >
                    <i>
                      <b>{config.promo.text}</b>
                    </i>
                  </a>
                </p>
              )}

              {/* Simple range - matches the image exactly */}
              <div
                className="px-3 py-4 rounded-3"
                style={{ backgroundColor: "rgba(13, 110, 253, 0.08)" }}
              >
                <div className="d-flex align-items-center justify-content-between">
                  <span className="fw-bold fs-5 text-body-emphasis">
                    {formatNumber(leftValue)}
                  </span>

                  <div className="flex-grow-1 mx-3 text-center">
                    <div className="text-body-emphasis fw-medium mb-1">
                      {idx.key} Tentative Range
                    </div>

                    <div
                      style={{
                        height: "1px",
                        backgroundColor: "#adb5bd",
                        width: "100%",
                      }}
                    />
                  </div>

                  <span className="fw-bold fs-5 text-body-emphasis">
                    {formatNumber(rightValue)}
                  </span>
                </div>
              </div>

            </div>
          </div>
        );
      })}
    </>
  );
}
