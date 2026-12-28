"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

import { CommonTable } from "../../../../components/CommonTable";
import { SectionLoadingCard } from "./section-loading-card";
import {
  createStockSectionLoader,
  SECTION_REQUEST_EVENT,
} from "./stock-section-loader.mjs";

const FINANCIAL_PLACEHOLDERS = [
  ["quarterly-results", "Quarterly Results"],
  ["profit-loss", "Profit & Loss"],
  ["balance-sheet", "Balance Sheet"],
  ["cash-flow", "Cash Flow"],
];

// next/dynamic loading components get no props, so the stock label for the
// placeholder titles comes from context.
const SectionLabelContext = createContext("Stock");

// Below-the-fold sections, kept out of the first JS chunk. The placeholders
// keep the section-nav anchors in place while a chunk downloads.
const FinancialsSection = dynamic(() => import("./financials-section"), {
  loading: () => <FinancialsPlaceholder />,
});
const ShareholdingSection = dynamic(() => import("./shareholding-section"), {
  loading: () => <ShareholdingPlaceholder />,
});
const MutualFundHoldingsSection = dynamic(
  () => import("./mutual-fund-holdings-section"),
  {
    loading: () => <MutualFundHoldingsPlaceholder />,
  },
);
const CorporateActionsSection = dynamic(
  () => import("./corporate-actions-section"),
  {
    loading: () => <CorporateActionsPlaceholder />,
  },
);

// Fetch the clicked tab's JS in parallel with its data.
function preloadSection(id) {
  if (FINANCIAL_PLACEHOLDERS.some(([key]) => key === id)) {
    return import("./financials-section");
  }
  if (id === "share-holdings") return import("./shareholding-section");
  if (id === "mf-holdings") return import("./mutual-fund-holdings-section");
  if (id === "corporate-actions") return import("./corporate-actions-section");
}

function useStockSections(coCode, isin, markerRef) {
  const [sections, setSections] = useState({});

  useEffect(() => {
    const loader = createStockSectionLoader(coCode, isin, (id, data) => {
      setSections((current) => ({ ...current, [id]: data }));
    });
    const select = (id) => {
      loader.select(id);
      // next/dynamic still handles rendering and retries a failed preload.
      preloadSection(id)?.catch(() => {});
    };
    const handleRequest = (event) => select(event.detail);
    window.addEventListener(SECTION_REQUEST_EVENT, handleRequest);

    let observer;
    let disposed = false;
    // Read deep links after mount, skipping discarded Strict Mode effects.
    queueMicrotask(() => {
      if (disposed) return;
      select(window.location.hash.slice(1));
      if (!observer) loader.loadRemaining();
    });

    if ("IntersectionObserver" in window && markerRef.current) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting || entry?.boundingClientRect.top < 0) {
            observer.disconnect();
            loader.loadRemaining();
          }
        },
        { rootMargin: "800px 0px" },
      );
      observer.observe(markerRef.current);
    }

    return () => {
      disposed = true;
      window.removeEventListener(SECTION_REQUEST_EVENT, handleRequest);
      observer?.disconnect();
      loader.dispose();
    };
  }, [coCode, isin, markerRef]);

  return sections;
}

function SectionPlaceholder({ id, title }) {
  return (
    <section
      className="mt-3 mt-lg-4"
      data-section-placeholder="true"
      id={id}
    >
      <SectionLoadingCard title={title} />
    </section>
  );
}

function FinancialsPlaceholder() {
  const label = useContext(SectionLabelContext);

  return (
    <section className="mt-3 mt-lg-4">
      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        {label} Financials
      </h2>
      <div className="d-grid gap-3 gap-lg-4">
        {FINANCIAL_PLACEHOLDERS.map(([id, title]) => (
          <div data-section-placeholder="true" id={id} key={id}>
            <SectionLoadingCard headingTag="h3" title={`${label} ${title}`} />
          </div>
        ))}
      </div>
    </section>
  );
}

function ShareholdingPlaceholder() {
  const label = useContext(SectionLabelContext);

  return (
    <SectionPlaceholder
      id="share-holdings"
      title={`${label} Shareholding Pattern`}
    />
  );
}

function MutualFundHoldingsPlaceholder() {
  const label = useContext(SectionLabelContext);

  return (
    <SectionPlaceholder
      id="mf-holdings"
      title={`${label} - Mutual Fund Holdings`}
    />
  );
}

function CorporateActionsPlaceholder() {
  const label = useContext(SectionLabelContext);

  return (
    <SectionPlaceholder
      id="corporate-actions"
      title={`${label} Corporate Actions`}
    />
  );
}

function CompanyDetailsPlaceholder({ title }) {
  return (
    <section
      className="mt-3 mt-lg-4"
      data-section-placeholder="true"
      id="company-details"
    >
      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">{title}</h2>
      <SectionLoadingCard />
    </section>
  );
}

export default function DeferredSectionsClient({
  beforeCorporateActions,
  coCode,
  company,
  companyName,
  isin,
  symbol,
}) {
  const markerRef = useRef(null);
  const sections = useStockSections(coCode, isin, markerRef);
  const shareholding = sections["share-holdings"];
  const fundHoldings = sections["mf-holdings"];
  const corporateActions = sections["corporate-actions"];
  const companyDetails = sections["company-details"];

  return (
    <SectionLabelContext.Provider value={symbol || companyName || "Stock"}>
      <div ref={markerRef} aria-hidden="true" />
      {FINANCIAL_PLACEHOLDERS.some(([id]) => id in sections) ? (
        <FinancialsSection
          companyName={companyName}
          data={sections}
          symbol={symbol}
        />
      ) : (
        <FinancialsPlaceholder />
      )}

      {shareholding === undefined ? (
        <ShareholdingPlaceholder />
      ) : shareholding ? (
        <ShareholdingSection
          patternRows={shareholding.shareholdingPattern}
          rows={shareholding.shareholding}
          symbol={symbol}
        />
      ) : null}

      {fundHoldings === undefined ? (
        <MutualFundHoldingsPlaceholder />
      ) : fundHoldings ? (
        <MutualFundHoldingsSection
          rows={fundHoldings.fundHoldings}
          symbol={symbol}
        />
      ) : null}

      {beforeCorporateActions}
      {corporateActions === undefined ? (
        <CorporateActionsPlaceholder />
      ) : (
        <CorporateActionsSection
          categories={corporateActions?.categories}
          fallbackRows={corporateActions?.fallbackRows}
          coCode={coCode}
          isin={isin}
          symbol={symbol}
        />
      )}

      {companyDetails === undefined ? (
        <CompanyDetailsPlaceholder
          title={`${symbol || companyName} Company Details`}
        />
      ) : (
        <CompanyDetailsSection
          companyName={companyName}
          fallback={company}
          management={companyDetails?.management}
          rows={companyDetails?.companyBackground}
          symbol={symbol}
        />
      )}
    </SectionLabelContext.Provider>
  );
}

function CompanyDetailsSection({
  companyName,
  fallback,
  management,
  rows,
  symbol,
}) {
  const detail = Array.isArray(rows) && rows.length ? rows[0] : fallback;
  const registeredOfficeRows = buildRegisteredOfficeRows(detail);
  const registrarRows = buildRegistrarRows(detail);
  const managementRows = buildManagementRows(management);

  return (
    <section id="company-details" className="mt-3 mt-lg-4">
      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        {symbol || companyName} Company Details
      </h2>

      {registeredOfficeRows.length ||
      registrarRows.length ||
      managementRows.length ? (
        <div className="border rounded-3 overflow-hidden">
          <div className="row g-0">
            {/* Registered Office */}
            <div className="col-12 col-lg-4">
              <CompanyDetailCard title="Registered Office">
                <CompanyDetailRows rows={registeredOfficeRows} />
              </CompanyDetailCard>
            </div>

            {/* Registrars */}
            <div className="col-12 col-lg-4">
              <CompanyDetailCard className="border-start" title="Registrars">
                <CompanyDetailRows rows={registrarRows} />
              </CompanyDetailCard>
            </div>

            {/* Management */}
            <div className="col-12 col-lg-4">
              <CompanyDetailCard className="border-start" title="Management">
                <ManagementDetailsTable rows={managementRows} />
              </CompanyDetailCard>
            </div>
          </div>
        </div>
      ) : (
        <div className="border rounded-3 bg-body p-4 text-center text-secondary">
          Company details are currently unavailable.
        </div>
      )}
    </section>
  );
}

function CompanyDetailCard({ children, className = "", title }) {
  return (
    <article
      className={`bg-body h-100 d-flex flex-column overflow-hidden ${className}`.trim()}
    >
      <div className="px-3 pt-3 pb-2 flex-shrink-0">
        <h3 className="fs-6 fw-bold mb-0 text-body-emphasis">{title}</h3>
      </div>
      <div className="flex-grow-1 overflow-auto" style={{ maxHeight: 330 }}>
        {children}
      </div>
    </article>
  );
}

function CompanyDetailRows({ rows }) {
  if (!rows.length) {
    return (
      <div className="p-3 small text-secondary">
        Data is currently unavailable.
      </div>
    );
  }

  return (
    <CommonTable
      columns={[
        {
          key: "label",
          title: "Field",
          cellTag: "th",
          cellClassName: "px-2 py-2 text-nowrap fw-normal text-body-emphasis",
        },
        {
          key: "value",
          title: "Value",
          cellClassName: "px-2 py-2 text-secondary",
        },
      ]}
      data={rows}
      compactMobile={false}
      containerClassName="border-0 rounded-0"
      tableClassName="small table-striped table-borderless"
    />
  );
}

function ManagementDetailsTable({ rows }) {
  if (!rows.length) {
    return (
      <div className="p-3 small text-secondary">
        Data is currently unavailable.
      </div>
    );
  }

  return (
    <CommonTable
      columns={[
        {
          key: "name",
          title: "Name",
          cellClassName: "px-2 py-2 text-secondary",
        },
        {
          key: "designation",
          title: "Designation",
          cellClassName: "px-2 py-2 text-secondary",
        },
      ]}
      data={rows}
      compactMobile={false}
      containerClassName="border-0 rounded-0"
      responsiveClassName="overflow-auto"
      tableClassName="small table-striped table-borderless"
    />
  );
}

function buildRegisteredOfficeRows(detail) {
  return compactDetailRows([
    [
      "Address",
      joinCompanyDetailParts([
        getValue(detail, ["REGADD1", "regadd1"]),
        getValue(detail, ["REGADD2", "regadd2"]),
        getValue(detail, ["REGADD3", "regadd3"]),
        getValue(detail, ["REGADD4", "regadd4"]),
      ]),
    ],
    ["City", getValue(detail, ["REGDIST", "regdist", "City", "city"])],
    ["State", getValue(detail, ["REGSTATE", "regstate", "State", "state"])],
    [
      "Pin Code",
      cleanCompanyDetailNumber(getValue(detail, ["REGPIN", "regpin"])),
    ],
    [
      "Tel. No.",
      joinCompanyDetailParts([
        getValue(detail, ["TEL1", "tel1"]),
        getValue(detail, ["TEL2", "tel2"]),
      ]),
    ],
    [
      "Fax. No.",
      joinCompanyDetailParts([
        getValue(detail, ["FAX1", "fax1"]),
        getValue(detail, ["FAX2", "fax2"]),
      ]),
    ],
    ["Email", getValue(detail, ["EMAIL", "email"])],
    ["Internet", getValue(detail, ["INTERNET", "internet"])],
  ]);
}

function buildRegistrarRows(detail) {
  return compactDetailRows([
    ["Name", getValue(detail, ["REG_NAME", "reg_name"])],
    [
      "Address",
      joinCompanyDetailParts([
        getValue(detail, ["REG_ADD1", "reg_add1"]),
        getValue(detail, ["REG_ADD2", "reg_add2"]),
        getValue(detail, ["REG_ADD3", "reg_add3"]),
        getValue(detail, ["REG_ADD4", "reg_add4"]),
      ]),
    ],
    ["Tel. No.", getValue(detail, ["REG_TEL", "reg_tel"])],
    ["Fax. No", getValue(detail, ["REG_FAX", "reg_fax"])],
    ["Email", getValue(detail, ["REG_EMAIL", "reg_email"])],
    ["Internet", getValue(detail, ["REG_INTERNET", "reg_internet"])],
    ["Group", getValue(detail, ["FLAG", "flag"])],
  ]);
}

function buildManagementRows(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => ({
      designation: String(
        getValue(row, ["dir_desg", "DIR_DESG", "Designation", "designation"]) ||
          "",
      ).trim(),
      name: String(
        getValue(row, ["dir_name", "DIR_NAME", "Name", "name"]) || "",
      ).trim(),
      sort: Number(getValue(row, ["slno", "SLNO", "sort"]) || 0),
    }))
    .filter((row) => row.name || row.designation)
    .sort((a, b) => a.sort - b.sort);
}

function compactDetailRows(rows) {
  return rows
    .map(([label, value]) => ({
      label,
      value: String(value || "").trim(),
    }))
    .filter((row) => row.value);
}

function joinCompanyDetailParts(parts) {
  return parts
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(", ");
}

function cleanCompanyDetailNumber(value) {
  const text = String(value || "").trim();

  return text.endsWith(".0") ? text.slice(0, -2) : text;
}

function getValue(source, keys) {
  if (!source || typeof source !== "object") {
    return "";
  }

  for (const key of keys) {
    const value = source[key];

    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return "";
}
