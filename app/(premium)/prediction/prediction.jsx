"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { PredictionSidebar } from "./prediction-sidebar";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import LeadForm from "../../../components/LeadForm";

const INDEX_ORDER = ["SENSEX", "NIFTY", "BANKNIFTY", "FINNIFTY"];

const INDEX_CONFIG = {
  SENSEX: {
    extraLink: {
      href: "https://www.equitypandit.com/weekly-outlook/",
      text: "View Weekly Outlook For Major Stocks.",
    },
  },
  NIFTY: {
    promo: {
      href: "https://equitypandit.in/next-multibagger?sr=PREDICTION-LINK&utm_source=PREDICTION-LINK&utm_medium=EP_Com&utm_campaign=Redirect&utm_id=EP_com&utm_content=Link",
      text: "The multibagger stock for April 2026 will be released soon!",
    },
    extraLink: {
      href: "https://www.equitypandit.com/unicorn/market-prediction",
      text: "View NIFTY Full Analysis at UNICORN SIGNALS",
    },
  },
  BANKNIFTY: {
    extraLink: {
      href: "https://www.equitypandit.com/unicorn/market-prediction",
      text: "View BANKNIFTY Full Analysis at UNICORN SIGNALS",
    },
  },
  FINNIFTY: {
    extraLink: {
      href: "https://www.equitypandit.com/unicorn/market-prediction",
      text: "View FINNIFTY Full Analysis at UNICORN SIGNALS",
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

  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleString("en-US", { month: "short" });
  const year = d.getFullYear();

  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "pm" : "am";
  hours = hours % 12 || 12;
  const hoursStr = String(hours).padStart(2, "0");

  return {
    iso: d.toISOString(),
    label: `${day} ${month} ${year}, ${hoursStr}:${minutes} ${period}`,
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

  if (flatList.length === 0) {
    console.warn(
      "[market-prediction] no prediction rows found — raw:",
      JSON.stringify(records, null, 2),
    );
    return [];
  }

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

function readClientCookie() {
  if (typeof document === "undefined") return "";

  try {
    return document.cookie || "";
  } catch {
    return "";
  }
}

export default function MarketPrediction({ initialData }) {
  const [stickyVisible, setStickyVisible] = useState(false);
  const [mobileError, setMobileError] = useState("");
  const [dismissedKeys, setDismissedKeys] = useState([]);

  const allIndices = useMemo(() => buildIndices(initialData), [initialData]);
  const indices = useMemo(
    () => allIndices.filter((idx) => !dismissedKeys.includes(idx.key)),
    [allIndices, dismissedKeys],
  );

  const removeCard = (key) => {
    setDismissedKeys((current) =>
      current.includes(key) ? current : [...current, key],
    );
  };

  const updatedAt = useMemo(
    () => formatUpdatedAt(allIndices.find((idx) => idx.updatedAt)?.updatedAt),
    [allIndices],
  );

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Market Prediction", href: "/prediction" },
  ];

  useEffect(() => {
    if (readClientCookie().indexOf("popupClosed=true") === -1) {
      setStickyVisible(true);
    }
  }, []);

  const setCookie = (name, value, hours) => {
    const d = new Date();
    d.setTime(d.getTime() + hours * 60 * 60 * 1000);
    try {
      document.cookie = `${name}=${value};expires=${d.toUTCString()};path=/`;
    } catch {}
  };

  const closePopup = () => {
    setStickyVisible(false);
    setCookie("popupClosed", "true", 1);
  };

  const checkLength = (event) => {
    const value = event.target.value.replace(/\D/g, "").slice(0, 10);
    event.target.value = value;

    if (value.length > 0 && value.length !== 10) {
      setMobileError("Contact number must be 10 digits.");
    } else {
      setMobileError("");
    }
  };

  const checkMobileNo = (event) => {
    const phone = document.getElementById("phone")?.value || "";

    if (!/^\d{10}$/.test(phone)) {
      event.preventDefault();
      setMobileError("Please enter a valid 10-digit contact number.");
      return false;
    }

    setMobileError("");
    return true;
  };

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
            <Breadcrumbs breadcrumbs={breadcrumbs} />

            <h1 className="fs-3 fw-bold lh-sm text-body-emphasis mb-0">
              Market Prediction
            </h1>
            {updatedAt && (
              <time dateTime={updatedAt.iso} className="small text-secondary">
                Last Updated At: {updatedAt.label}
              </time>
            )}

            {indices.length === 0 && allIndices.length === 0 && (
              <p className="text-body-secondary mt-3">
                Prediction data is temporarily unavailable. Please check back
                shortly.
              </p>
            )}

            {indices.length === 0 && allIndices.length > 0 && (
              <p className="text-body-secondary mt-3">
                You've removed all prediction cards.{" "}
                <button
                  type="button"
                  className="btn btn-link p-0 align-baseline"
                  onClick={() => setDismissedKeys([])}
                >
                  Show them again
                </button>
                .
              </p>
            )}

            {indices.map((idx) => {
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
                  <div className="">
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <h2 className="text-danger fs-4 fw-medium mb-0">
                        {idx.key} Prediction
                      </h2>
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

                    {config.extraLink && (
                      <h4 className="d-none mt-3 mb-0">
                        <i>
                          Click here to{" "}
                          <a href={config.extraLink.href}>
                            <b className="text-primary text-decoration-underline">
                              {config.extraLink.text}
                            </b>
                          </a>
                        </i>
                      </h4>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 bg-body rounded-3">
            {/* <form
              id="foo"
              method="POST"
              className="border rounded-3 border-warning"
              onSubmit={checkMobileNo}
            >
              <div className="border rounded-3 m-2 bg-warning bg-opacity-25 p-2 justify-content-center text-center">
                <div className="row g-3">
                  <div className="col-md-12">
                    <h2 className="fs-4 text-body-emphasis">
                      Get EP Multibagger Stock For Aug 2026
                    </h2>
                  </div>
                  <div className="col-md-4">
                    <div className="input-group">
                      <span className="input-group-text">
                        <i className="fa fa-user"></i>
                      </span>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        className="form-control"
                        placeholder="Full Name"
                        required
                      />
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="input-group">
                      <span className="input-group-text">
                        <i className="fa fa-envelope"></i>
                      </span>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        className="form-control"
                        placeholder="E-Mail"
                        required
                      />
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="input-group">
                      <span className="input-group-text">
                        <i className="fa fa-mobile"></i>
                      </span>
                      <input
                        id="phone"
                        onKeyUp={checkLength}
                        name="phone"
                        type="number"
                        className="form-control"
                        placeholder="Contact Number"
                        required
                      />
                      <label
                        className="text-danger"
                        id="MobileError"
                        style={{ display: mobileError ? "block" : "none" }}
                      >
                        {mobileError}
                      </label>
                    </div>
                  </div>
                  <div className="col-md-12">
                    <input
                      type="hidden"
                      value="PREDICTION"
                      id="source"
                      name="source"
                    />
                    <input
                      type="hidden"
                      value="multibagger"
                      id="page"
                      name="page"
                    />
                    <input
                      type="hidden"
                      value="0"
                      id="download"
                      name="download"
                    />
                    <input
                      className="form-check-input"
                      type="checkbox"
                      name="tterms"
                      value="accepted"
                      required
                    />
                    <label>
                      {" "}
                      I agree to the{" "}
                      <a
                        className="fw-bold text-decoration-underline"
                        href="https://www.equitypandit.com/terms-and-conditions/"
                      >
                        Terms & Conditions
                      </a>
                    </label>
                    <br />
                    <button className="btn btn-success mt-2" name="tsubmit_buy">
                      Submit
                    </button>
                  </div>
                </div>
              </div>
            </form> */}
            <LeadForm source="PREDICTION" page="prediction" />
          </div>
        </div>

        <div className="col-12 col-xl-3">
          <PredictionSidebar />
        </div>
      </div>
    </BootstrapPageShell>
  );
}
