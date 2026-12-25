"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import Chart from "chart.js/auto";
import { SectionLoadingCard } from "./section-loading-card";

const statementConfigs = [
  {
    id: "quarterly-results",
    title: "Quarterly Results",
    empty: "quarterly results",
    rows: [
      {
        label: "Sales",
        match: ["Net Sales", "Sales Turnover"],
        expandable: true,
      },
      { label: "Expenses", match: ["Total Expenditure"] },
      {
        label: "Operating Profit",
        calculated: "operatingProfit",
        strong: true,
      },
      { label: "OPM %", calculated: "opm" },
      { label: "Other Income", match: ["Other Income"] },
      { label: "Interest", match: ["Interest"] },
      { label: "Depreciation", match: ["Depreciation"] },
      { label: "Profit before tax", calculated: "profitBeforeTax" },
      { label: "Tax %", calculated: "taxRate" },
      {
        label: "Net Profit",
        match: ["Reported Profit After Tax", "Reported Net Profit"],
        expandable: true,
        strong: true,
      },
      {
        label: "EPS in Rs",
        match: ["EPS (Unit Curr.)", "Earnings Per Share-Unit Curr"],
        strong: true,
      },
    ],
  },
  {
    id: "profit-loss",
    title: "Profit & Loss",
    empty: "profit & loss statement",
    rows: [
      {
        label: "Sales",
        match: [
          "Net Sales",
          "Sales Turnover",
          "Total Income",
          "Interest Earned",
        ],
        expandable: true,
      },
      { label: "Expenses", match: ["Total Expenditure"], expandable: true },
      {
        label: "Operating Profit",
        match: ["Operating Profit", "PBIDT"],
        strong: true,
      },
      { label: "OPM %", calculated: "opm" },
      { label: "Other Income", match: ["Other Income"] },
      { label: "Interest", match: ["Interest"] },
      { label: "Depreciation", match: ["Depreciation"] },
      { label: "Profit before tax", match: ["Profit Before Tax", "PBDT"] },
      { label: "Tax %", calculated: "taxRate" },
      {
        label: "Net Profit",
        match: ["Reported Net Profit", "Reported Profit After Tax"],
        strong: true,
      },
      {
        label: "EPS",
        match: ["Earnings Per Share-Unit Curr", "EPS (Unit Curr.)"],
      },
    ],
  },
  {
    id: "balance-sheet",
    title: "Balance Sheet",
    empty: "balance sheet",
    rows: [
      { label: "Equity Capital", match: ["Share Capital", "Capital"] },
      { label: "Reserves", match: ["Reserves Total"] },
      { label: "Deposits", match: ["Deposits"] },
      {
        label: "Borrowings",
        match: ["Borrowings", "Total Debt"],
        expandable: true,
      },
      {
        label: "Other Liabilities",
        calculated: "otherLiabilities",
        expandable: true,
      },
      {
        label: "Total Liabilities",
        calculated: "totalLiabilities",
        strong: true,
      },
      {
        label: "Fixed Assets",
        match: ["Fixed Assets", "Net Block"],
        expandable: true,
      },
      { label: "CWIP", match: ["Capital Work in Progress"] },
      { label: "Investments", match: ["Investments"] },
      { label: "Other Assets", calculated: "otherAssets", expandable: true },
      { label: "Total Assets", calculated: "totalAssets", strong: true },
      { label: "Contingent Liabilities", match: ["Contingent Liabilities"] },
    ],
  },
  {
    id: "cash-flow",
    title: "Cash Flow",
    empty: "cash flow",
    rows: [
      {
        label: "Cash from Operating Activity",
        match: [
          "Cash from Operating Activity",
          "Net Cash from Operating Activities",
        ],
        strong: true,
      },
      {
        label: "Cash from Investing Activity",
        match: [
          "Cash from Investing Activity",
          "Net Cash Used in Investing Activities",
        ],
      },
      {
        label: "Cash from Financing Activity",
        match: [
          "Cash from Financing Activity",
          "Net Cash Used in Financing Activities",
        ],
      },
      {
        label: "Net Cash Flow",
        match: ["Net Cash Flow", "Net Inc/Dec In Cash And Cash Equivalents"],
        strong: true,
      },
      {
        label: "Opening Cash",
        match: [
          "Opening Cash & Cash Equivalents",
          "Cash and Cash Equivalents at Beginning",
        ],
      },
      {
        label: "Closing Cash",
        match: [
          "Closing Cash & Cash Equivalents",
          "Cash and Cash Equivalents at End",
        ],
      },
    ],
  },
];

const bankQuarterlyRows = [
  {
    label: "Revenue",
    match: ["Net Sales"],
    expandable: true,
    strong: true,
  },
  { label: "Interest", match: ["Interest", "Interest Expended"], strong: true },
  {
    label: "Expenses",
    match: ["Total Expenditure"],
    expandable: true,
    strong: true,
  },
  {
    label: "Financing Profit",
    calculated: "financingProfit",
    strong: true,
  },
  { label: "Financing Margin %", calculated: "financingMargin" },
  { label: "Other Income", match: ["Other Income"], expandable: true },
  { label: "Depreciation", match: ["Depreciation"] },
  { label: "Profit before tax", calculated: "profitBeforeTax" },
  { label: "Tax %", calculated: "taxRate" },
  {
    label: "Net Profit",
    match: ["Reported Profit After Tax", "Reported Net Profit"],
    expandable: true,
    strong: true,
  },
  {
    label: "EPS in Rs",
    match: [
      "Calculated EPS (Unit Curr.)",
      "EPS (Unit Curr.)",
      "Earnings Per Share-Unit Curr",
    ],
    strong: true,
  },
];

const bankProfitLossRows = [
  {
    label: "Revenue",
    match: ["Interest Earned"],
    expandable: true,
    strong: true,
  },
  {
    label: "Interest",
    match: ["Interest expended", "Interest  expended"],
    strong: true,
  },
  {
    label: "Expenses",
    calculated: "bankProfitLossExpenses",
    expandable: true,
    strong: true,
  },
  {
    label: "Financing Profit",
    calculated: "bankProfitLossFinancingProfit",
    strong: true,
  },
  { label: "Financing Margin %", calculated: "bankProfitLossFinancingMargin" },
  { label: "Other Income", match: ["Other Income"], expandable: true },
  { label: "Depreciation", match: ["Depreciation"] },
  { label: "Profit before tax", calculated: "bankProfitBeforeTax" },
  { label: "Tax %", calculated: "bankProfitLossTaxRate" },
  {
    label: "Net Profit",
    match: ["Reported Net Profit"],
    expandable: true,
    strong: true,
  },
  {
    label: "EPS in Rs",
    match: ["Earnings Per Share-Unit Curr"],
    strong: true,
  },
  {
    label: "Dividend Payout %",
    calculated: "dividendPayout",
    expandable: true,
    strong: true,
  },
];

const expandableChildren = {
  "quarterly-results:Revenue": ["Net Sales", "Other Operating Income"],
  "quarterly-results:Sales": ["Net Sales", "Other Operating Income"],
  "quarterly-results:Net Profit": [
    { label: "Tax", match: ["Tax"] },
    {
      label: "Reported Profit After Tax",
      match: ["Reported Profit After Tax"],
    },
    { label: "Extra-ordinary Item", match: ["Extra-ordinary Items"] },
    {
      label: "Adjusted Profit After Extra-ordinary item",
      match: ["Adjusted Profit After Extra-ordinary item"],
    },
  ],
  "quarterly-results:Expenses": [
    [
      "Payments to/Provisions for Employees",
      "Payments to and Provisions for Employees",
      "Employee Cost",
    ],
    [
      "Operating Expenses & Administrative Expenses",
      "Operating  Expenses & Administrative Expenses",
      "Operating Expenses and Administrative Expenses",
    ],
    [
      "Other Expenses, Provisions & Contingencies",
      "Other Expenses Provisions & Contingencies",
      "Other Expenses",
    ],
    ["Total Expenditure", "Expenses"],
  ],
  "quarterly-results:Other Income": [
    { label: "Reported Other Income", match: ["Other Income"] },
    { label: "Extra-ordinary Item", match: ["Extra-ordinary Items"] },
  ],
  "profit-loss:Sales": [
    "Sales Turnover",
    "Net Sales",
    "Interest Earned",
    "Other Income",
    "Total Income",
  ],
  "profit-loss:Expenses": [
    "Interest  expended",
    "Payments to/Provisions for Employees",
    "Operating  Expenses & Administrative Expenses",
    "Other Expenses, Provisions & Contingencies",
    "Raw Materials",
    "Power & Fuel Cost",
    "Employee Cost",
    "Selling & Administrative Expenses",
    "Miscellaneous Expenses",
    "Total Expenditure",
  ],
  "profit-loss:Revenue": [
    { label: "Interest Earned", match: ["Interest Earned"] },
  ],
  "profit-loss:Other Income": [
    { label: "Reported Other Income", match: ["Other Income"] },
  ],
  "profit-loss:Net Profit": [
    { label: "Provision for Tax", match: ["Provision for Tax"] },
    { label: "Deferred Tax", match: ["Deferred Tax"] },
    { label: "Fringe Benefit Tax", match: ["Fringe Benefit tax"] },
    { label: "Reported Net Profit", match: ["Reported Net Profit"] },
    { label: "Adjusted Net Profit", match: ["Adjusted Net Profit"] },
  ],
  "profit-loss:Dividend Payout %": [
    { label: "Dividend Per Share (Rs)", match: ["Dividend Per Share(Rs)"] },
    { label: "Equity Dividend %", match: ["Equity Dividend %"] },
  ],
  "balance-sheet:Borrowings": [
    "Secured Loans",
    "Unsecured Loans",
    "Borrowings",
    "Total Debt",
  ],
  "balance-sheet:Other Liabilities": [
    "Other Liabilities & Provisions",
    "Other Liabilities",
    "Current Liabilities",
    "Provisions",
    "Total Current Liabilities & Provisions",
  ],
  "balance-sheet:Fixed Assets": [
    "Gross Block",
    "Less : Accumulated Depreciation",
    "Net Block",
    "Capital Work in Progress",
  ],
  "balance-sheet:Other Assets": [
    "Advances",
    "Cash & Balances with RBI",
    "Balances with Banks & money at Call",
    "Inventories",
    "Sundry Debtors",
    "Cash and Bank Balance",
    "Loans and Advances",
    "Total Current Assets",
    "Net Deferred Tax",
    "Other Assets",
  ],
};

const cashFlowChildren = {
  "Cash from Operating Activity": [
    "Net Profit before Tax and Extraordinary Items",
    "Depreciation",
    "Interest (Net)",
    "P/L on Sales of Assets",
    "P/L on Sales of Invest",
    "Prov. and W/O (Net)",
    "Others",
    "Total Adjustments (PBT and Extraordinary Items)",
    "Operating Profit before Working Capital Changes",
    "Trade and Other Receivables",
    "Inventories",
    "Trade Payables",
    "Cash Generated from Operations",
    "Direct Taxes Paid",
    "Net Cash from Operating Activities",
    "Cash Flow before Extraordinary Items",
  ],
  "Cash from Investing Activity": [
    "Purchase of Fixed Assets",
    "Sale of Fixed Assets",
    "Purchase of Investments",
    "Sale of Investments",
    "Interest Received",
    "Dividend Received",
    "Net Cash Used in Investing Activities",
    "Net Cash from Investing Activities",
  ],
  "Cash from Financing Activity": [
    "Proceeds from Borrowings",
    "Repayment of Borrowings",
    "Proceeds from Issue of Share Capital",
    "Dividend Paid",
    "Interest Paid",
    "Net Cash Used in Financing Activities",
    "Net Cash from Financing Activities",
  ],
};

export default function FinancialsSection({ companyName, data, symbol }) {
  const [statementModes, setStatementModes] = useState({});
  const [expanded, setExpanded] = useState({});
  const [chartView, setChartView] = useState({});

  return (
    <section className="mt-3 mt-lg-4" id="financials">
      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        {symbol || companyName} Financials
      </h2>
      <div className="d-grid gap-3 gap-lg-4">
        {statementConfigs.map((config) => {
          if (data[config.id] === undefined) {
            return (
              <div data-section-placeholder="true" id={config.id} key={config.id}>
                <SectionLoadingCard
                  headingTag="h3"
                  title={`${symbol || companyName} ${config.title}`}
                />
              </div>
            );
          }
          const mode = statementModes[config.id] || "standalone";
          // Cash flow can also use the other annual statements as a fallback.
          const statements = Object.fromEntries(
            statementConfigs.map(({ id }) => [id, data[id]?.[mode] || []]),
          );
          const activeLabel =
            mode === "standalone" ? "Standalone" : "Consolidated";

          return (
            <FinancialStatement
              activeLabel={activeLabel}
              companyName={companyName}
              config={config}
              expanded={expanded}
              key={config.id}
              mode={mode}
              rows={statements[config.id]}
              statementRows={statements}
              chartView={chartView}
              setChartView={setChartView}
              setExpanded={setExpanded}
              setMode={(nextMode) =>
                setStatementModes((current) => ({
                  ...current,
                  [config.id]: nextMode,
                }))
              }
              symbol={symbol}
            />
          );
        })}
      </div>
    </section>
  );
}
// export default function FinancialsSection({ companyName, data, symbol }) {
//   const [mode, setMode] = useState("standalone");
//   const [expanded, setExpanded] = useState({});
//   const [chartView, setChartView] = useState({});

//   // NEW
//   const [activeTab, setActiveTab] = useState("quarterly-results");

//   const statements = data?.[mode] || {};
//   const activeLabel = mode === "standalone" ? "Standalone" : "Consolidated";

//   // NEW
//   const activeConfig = statementConfigs.find(
//     (config) => config.id === activeTab,
//   );

//   return (
//     <section className="mt-4" id="financials">
//       <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
//         {symbol || companyName} Financials
//       </h2>

//       {/* 4 Tabs */}
//       <div className="border-bottom">
//         <nav
//           className="institution-tabs nav nav-tabs screener-market-tabs"
//           aria-label="Index exchange"
//           role="tablist"
//         >
//           {statementConfigs.map((config) => (
//             <button
//               key={config.id}
//               type="button"
//               role="tab"
//               className={`nav-link flex-shrink-0 text-center text-nowrap px-3 py-2 ${
//                 activeTab === config.id
//                   ? "active text-primary"
//                   : "text-secondary"
//               }`}
//               aria-selected={activeTab === config.id}
//               onClick={() => setActiveTab(config.id)}
//             >
//               {config.title}
//             </button>
//           ))}
//         </nav>
//       </div>

//       {/* Selected Tab Table */}
//       {activeConfig && (
//         <FinancialStatement
//           activeLabel={activeLabel}
//           companyName={companyName}
//           config={activeConfig}
//           expanded={expanded}
//           mode={mode}
//           rows={statements[activeConfig.id]}
//           statementRows={statements}
//           chartView={chartView}
//           setChartView={setChartView}
//           setExpanded={setExpanded}
//           setMode={setMode}
//           symbol={symbol}
//         />
//       )}
//     </section>
//   );
// }
function FinancialStatement({
  activeLabel,
  companyName,
  config,
  expanded,
  mode,
  rows,
  statementRows,
  chartView,
  setChartView,
  setExpanded,
  setMode,
  symbol,
}) {
  const columns = getFinancialColumns(rows);
  const rowLookup = buildRowLookup(rows);
  const activeConfig = getActiveStatementConfig(config, rowLookup);
  const tableRows =
    config.id === "cash-flow"
      ? buildCashFlowRows(statementRows)
      : buildStatementRows(activeConfig, rowLookup, columns);
  const visibleTableRows = buildVisibleFinancialRows(
    tableRows,
    rowLookup,
    expanded,
  );
  const labelColumnWidth = 170;
  const financialColumnWidth = 112;
  const financialTableWidth =
    labelColumnWidth + columns.length * financialColumnWidth;
  const showChart = Boolean(chartView[config.id]);
  return (
    <article
      className="border rounded-3 bg-body overflow-hidden"
      id={config.id}
    >
      {config.id !== "cash-flow" ? (
        // <div className="d-flex flex-column flex-sm-row align-items-start justify-content-between gap-2 px-3 pt-3 pb-2">
        //   <div className="overflow-hidden" style={{ minWidth: 0 }}>
        //     <h3 className="h6 fw-bold mb-1 text-body-emphasis">
        //       {symbol || companyName} {config.title}
        //     </h3>
        //     <div className="small text-secondary d-flex flex-column flex-sm-row align-items-start align-items-sm-center gap-1">
        //       <span>{activeLabel} Figures in Rs. Crores</span>
        //       <button
        //         className="btn btn-link btn-sm align-baseline p-0 ms-sm-1 text-start"
        //         onClick={() =>
        //           setMode(mode === "standalone" ? "consolidated" : "standalone")
        //         }
        //         type="button"
        //       >
        //         <span className="d-none d-sm-inline">/ </span>View{" "}
        //         {mode === "standalone" ? "Consolidated" : "Standalone"}
        //       </button>
        //     </div>
        //   </div>
        //   <button
        //     className="btn btn-sm btn-outline-primary d-inline-flex align-items-center justify-content-center gap-1 fw-semibold"
        //     onClick={() =>
        //       setChartView((current) => ({
        //         ...current,
        //         [config.id]: !current[config.id],
        //       }))
        //     }
        //     type="button"
        //   >
        //     <i
        //       className={
        //         showChart ? "fa-solid fa-list" : "fa-solid fa-chart-column"
        //       }
        //       aria-hidden="true"
        //     />
        //     {showChart ? "View Data" : "View Chart"}
        //   </button>
        // </div>
        <div className="d-flex align-items-start justify-content-between gap-2 px-3 py-2">
          <div className="overflow-hidden flex-grow-1" style={{ minWidth: 0 }}>
            <h3 className="fs-6 fw-bold mb-1 text-body-emphasis">
              {symbol || companyName} {config.title}
            </h3>

            <div className="small text-secondary d-flex flex-wrap align-items-baseline gap-1 mb-0">
              <p className="mb-0">{activeLabel} Figures in Rs. Crores</p>

              <button
                className="btn btn-link btn-sm p-0 text-nowrap"
                style={{ fontSize: "inherit" }}
                onClick={() =>
                  setMode(mode === "standalone" ? "consolidated" : "standalone")
                }
                type="button"
              >
                / View {mode === "standalone" ? "Consolidated" : "Standalone"}
              </button>
            </div>
          </div>

          <button
            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center justify-content-center gap-1 fw-semibold flex-shrink-0"
            onClick={() =>
              setChartView((current) => ({
                ...current,
                [config.id]: !current[config.id],
              }))
            }
            type="button"
            aria-label={showChart ? "View Data" : "View Chart"}
            title={showChart ? "View Data" : "View Chart"}
          >
            <i
              className={
                showChart ? "fa-solid fa-list" : "fa-solid fa-chart-column"
              }
              aria-hidden="true"
            />

            <span className="d-none d-sm-inline">
              {showChart ? "View Data" : "View Chart"}
            </span>
          </button>
        </div>
      ) : null}

      {showChart && config.id === "quarterly-results" ? (
        <QuarterlyResultsChart columns={columns} rows={tableRows} />
      ) : showChart && config.id === "profit-loss" ? (
        <ProfitLossChart columns={columns} rows={tableRows} />
      ) : showChart && config.id === "balance-sheet" ? (
        <BalanceSheetChart columns={columns} rows={tableRows} />
      ) : config.id === "cash-flow" ? (
        <CashFlowSection
          activeLabel={activeLabel}
          companyName={companyName}
          rows={tableRows}
          setMode={setMode}
          mode={mode}
          symbol={symbol}
        />
      ) : tableRows.length && columns.length ? (
        config.id === "quarterly-results" ? (
          <QuarterlyResultsTable
            columns={columns}
            expanded={expanded}
            rows={visibleTableRows}
            setExpanded={setExpanded}
            labelColumnWidth={labelColumnWidth}
            financialColumnWidth={financialColumnWidth}
            tableWidth={financialTableWidth}
          />
        ) : config.id === "profit-loss" ? (
          <ProfitLossTable
            columns={columns}
            expanded={expanded}
            rows={visibleTableRows}
            setExpanded={setExpanded}
            labelColumnWidth={labelColumnWidth}
            financialColumnWidth={financialColumnWidth}
            tableWidth={financialTableWidth}
          />
        ) : config.id === "balance-sheet" ? (
          <BalanceSheetTable
            columns={columns}
            expanded={expanded}
            rows={visibleTableRows}
            setExpanded={setExpanded}
            labelColumnWidth={labelColumnWidth}
            financialColumnWidth={financialColumnWidth}
            tableWidth={financialTableWidth}
          />
        ) : null
      ) : (
        <div className="p-4 text-center text-secondary small">
          {config.empty} data is currently unavailable.
        </div>
      )}
    </article>
  );
}

function QuarterlyResultsTable({
  columns,
  rows,
  expanded,
  setExpanded,
  labelColumnWidth,
  financialColumnWidth,
  tableWidth,
}) {
  return (
    <FinancialStatementDataTable
      blinkChildRows
      columns={columns}
      expanded={expanded}
      labelColumnWidth={labelColumnWidth}
      financialColumnWidth={financialColumnWidth}
      rows={rows}
      setExpanded={setExpanded}
      tableWidth={tableWidth}
    />
  );
}

function ProfitLossTable({
  columns,
  rows,
  expanded,
  setExpanded,
  labelColumnWidth,
  financialColumnWidth,
  tableWidth,
}) {
  return (
    <FinancialStatementDataTable
      blinkChildRows
      columns={columns}
      expanded={expanded}
      labelColumnWidth={labelColumnWidth}
      financialColumnWidth={financialColumnWidth}
      rows={rows}
      setExpanded={setExpanded}
      tableWidth={tableWidth}
    />
  );
}

function BalanceSheetTable({
  columns,
  rows,
  expanded,
  setExpanded,
  labelColumnWidth,
  financialColumnWidth,
  tableWidth,
}) {
  return (
    <FinancialStatementDataTable
      blinkChildRows
      columns={columns}
      expanded={expanded}
      labelColumnWidth={labelColumnWidth}
      financialColumnWidth={financialColumnWidth}
      rows={rows}
      setExpanded={setExpanded}
      tableWidth={tableWidth}
    />
  );
}

function FinancialStatementDataTable({
  blinkChildRows = false,
  columns,
  rows,
  expanded,
  setExpanded,
  labelColumnWidth = 170,
  financialColumnWidth = 112,
  tableWidth,
}) {
  return (
    <div className="overflow-hidden bg-body shadow-none">
      <div className="table-responsive overflow-auto">
        <table
          className="table table-sm table-hover align-middle mb-0 small"
          style={{
            "--bs-table-border-color":
              "color-mix(in srgb, var(--bs-border-color) 38%, transparent)",
            minWidth: `${tableWidth}px`,
            width: `${tableWidth}px`,
          }}
        >
          <thead>
            <tr>
              <th
                className="position-sticky start-0 top-0 bg-body-tertiary fw-bold small text-nowrap px-2 py-3 text-start"
                scope="col"
                style={{
                  backgroundClip: "padding-box",
                  boxShadow:
                    "inset -1px 0 0 color-mix(in srgb, var(--bs-border-color) 38%, transparent)",
                  minWidth: labelColumnWidth,
                  width: labelColumnWidth,
                  zIndex: 1031,
                }}
              >
                Particulars
              </th>
              {columns.map((column) => (
                <th
                    className="sticky-top bg-body-tertiary fw-bold small text-end text-nowrap align-middle px-2"
                  key={column.key}
                  scope="col"
                  style={{
                    height: 38,
                    minWidth: financialColumnWidth,
                    width: financialColumnWidth,
                  }}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const isChildRow = row.rowType === "child";
              const isPrimaryHeadingRow =
                row.rowType === "parent" && row.expandable && row.childCount;
              const childRowBackground = "#cfe1fa";

              return (
                <tr
                  key={`${row.id ?? "row"}-${index}`}
                  ref={
                    blinkChildRows && isChildRow
                      ? (element) =>
                          blinkFinancialChildRow(element, childRowBackground)
                      : undefined
                  }
                >
                  <th
                    className="position-sticky start-0 px-2 py-2 text-wrap text-md-nowrap align-middle"
                    scope="row"
                    style={{
                      backgroundClip: "padding-box",
                      backgroundColor: "var(--bs-tertiary-bg)",
                      boxShadow:
                        "inset -1px 0 0 color-mix(in srgb, var(--bs-border-color) 38%, transparent)",
                      minHeight: 38,
                      minWidth: labelColumnWidth,
                      width: labelColumnWidth,
                      zIndex: 3,
                    }}
                  >
                    {row.rowType === "parent" &&
                    row.expandable &&
                    row.childCount ? (
                      <button
                        aria-expanded={Boolean(expanded[row.key])}
                        className="btn btn-link btn-sm d-inline-flex align-items-center gap-1 p-0 fw-semibold text-decoration-none text-start"
                        onClick={() =>
                          setExpanded((current) => {
                            const nextExpanded = !current[row.key];

                            return {
                              ...current,
                              [row.key]: nextExpanded,
                            };
                          })
                        }
                        title={row.label}
                        type="button"
                      >
                        <span className="d-inline-block d-md-none text-break align-bottom">
                          {row.label}
                        </span>
                        <span
                          className="d-none d-md-inline-block text-truncate align-bottom"
                          style={{ maxWidth: 145 }}
                        >
                          {row.label}
                        </span>
                        <span>{expanded[row.key] ? "-" : "+"}</span>
                      </button>
                    ) : (
                      <>
                        <span
                          className={
                            isChildRow
                              ? "d-inline-block d-md-none text-secondary ps-3 fw-normal text-break align-bottom"
                              : "d-md-none"
                          }
                          title={row.label}
                        >
                          {row.label}
                        </span>
                        <span
                          className={
                            isChildRow
                              ? "d-none d-md-inline-block text-truncate text-secondary ps-3 fw-normal align-bottom"
                              : "d-none d-md-inline"
                          }
                          style={isChildRow ? { maxWidth: 170 } : undefined}
                          title={row.label}
                        >
                          {row.label}
                        </span>
                      </>
                    )}
                  </th>
                  {columns.map((column) => (
                    <td
                      className={`px-2 text-end text-nowrap align-middle text-body-emphasis${
                        isPrimaryHeadingRow ? " fw-semibold" : ""
                      }`}
                      key={column.key}
                      style={{
                        minHeight: 38,
                        minWidth: financialColumnWidth,
                        width: financialColumnWidth,
                      }}
                    >
                      {formatFinancialValue(
                        row.values[column.key],
                        row.percent,
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function blinkFinancialChildRow(element, backgroundColor) {
  if (!element || element.dataset.blinked === "true") {
    return;
  }

  element.dataset.blinked = "true";
  element.querySelectorAll("th, td").forEach((cell) => {
    const originalBackgroundColor =
      window.getComputedStyle(cell).backgroundColor;

    cell.animate(
      [{ backgroundColor }, { backgroundColor: originalBackgroundColor }],
      {
        duration: 800,
        easing: "ease-out",
      },
    );
  });
}

function buildVisibleFinancialRows(rows, rowLookup, expanded) {
  return (Array.isArray(rows) ? rows : []).reduce((visibleRows, row) => {
    const currentRow = row || {};
    const childRows = getExpandableChildRows(rowLookup, currentRow.key).filter(
      Boolean,
    );
    const parent = {
      ...currentRow,
      childCount: childRows.length,
      id: currentRow.key,
      rowType: "parent",
    };

    if (!expanded[currentRow.key] || !childRows.length) {
      visibleRows.push(parent);
      return visibleRows;
    }

    visibleRows.push(
      parent,
      ...childRows.map((child, index) => ({
        id: `${currentRow.key}-${child.row.COLUMNNAME}-${index}`,
        key: `${currentRow.key}-${child.row.COLUMNNAME}-${index}`,
        label: child.label || cleanFinancialLabel(child.row.COLUMNNAME),
        percent: false,
        rowType: "child",
        values: child.row,
      })),
    );

    return visibleRows;
  }, []);
}

function getExpandableChildRows(rowLookup, rowKey) {
  const childNames = expandableChildren[rowKey] || [];

  return childNames.map((child) => {
    const labels = Array.isArray(child)
      ? child
      : Array.isArray(child?.match)
        ? child.match
        : [child];
    const row = findRow(rowLookup, labels);

    return row
      ? {
          label: child?.label,
          row,
        }
      : null;
  });
}

function CashFlowSection({
  activeLabel,
  companyName,
  mode,
  rows,
  setMode,
  symbol,
}) {
  const [expandedCashFlow, setExpandedCashFlow] = useState({});

  if (!rows.length) {
    return (
      <div className="p-4 text-center text-secondary small">
        Cash flow data is currently unavailable.
      </div>
    );
  }

  return (
    <div className="row g-0">
      <div className="col-lg-6">
        <div className="px-3 pt-3 pb-2">
          <div className="mb-2 overflow-hidden" style={{ minWidth: 0 }}>
            <h3 className="fs-6 fw-bold mb-1 text-body-emphasis">
              {symbol || companyName} Cash Flow
            </h3>
            <div className="small text-secondary d-flex flex-nowrap align-items-center gap-1">
              <span className="text-nowrap">
                {activeLabel} Figures in Rs. Crores
              </span>

              <button
                className="btn btn-link btn-sm align-baseline p-0 ms-1 text-start text-nowrap"
                onClick={() =>
                  setMode(mode === "standalone" ? "consolidated" : "standalone")
                }
                type="button"
              >
                <span>/ </span>View{" "}
                {mode === "standalone" ? "Consolidated" : "Standalone"}
              </button>
            </div>
          </div>
          {rows
            .filter((row) => row.showInList !== false)
            .map((row, rowIndex) => {
              const hasChildren = Boolean(row.children?.length);

              return (
                <div className="border-bottom" key={`${row.label}-${rowIndex}`}>
                  <button
                    aria-expanded={Boolean(expandedCashFlow[row.label])}
                    className="btn btn-link w-100 d-flex align-items-center justify-content-between gap-2 px-0 py-3 text-body text-decoration-none text-start"
                    disabled={!hasChildren}
                    onClick={() =>
                      setExpandedCashFlow((current) => ({
                        ...current,
                        [row.label]: !current[row.label],
                      }))
                    }
                    type="button"
                  >
                    <span className="text-break">{row.label}</span>
                    <span className="text-nowrap">
                      {formatFinancialValue(row.value)}
                      {hasChildren ? (
                        <i
                          className={`fa-solid ms-2 ${
                            expandedCashFlow[row.label]
                              ? "fa-chevron-up"
                              : "fa-chevron-down"
                          }`}
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                  </button>
                  {expandedCashFlow[row.label] && hasChildren ? (
                    <div className="small pb-2">
                      {row.children.map((child, childIndex) => (
                        <div
                          className="d-flex align-items-center justify-content-between gap-2 py-2 ps-3 text-secondary"
                          key={`${child.label}-${childIndex}`}
                        >
                          <span className="text-break">{child.label}</span>
                          <span className="text-nowrap">
                            {formatFinancialValue(child.value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
        </div>
      </div>
      <div className="col-lg-6">
        <div className="h-100 border-start">
          <div className="px-3 pt-3 pb-2">
            <h3 className="fs-6 fw-bold mb-0 text-body-emphasis">
              Cash Flow Chart
            </h3>
          </div>
          <CashFlowChart rows={rows} />
        </div>
      </div>
    </div>
  );
}

function CashFlowChart({ rows }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const themeVersion = useChartThemeVersion();
  const isMobile = useMediaQuery("(max-width: 575.98px)");

  useEffect(() => {
    if (!canvasRef.current || !rows.length) {
      return undefined;
    }

    const theme = getChartThemeColors();

    chartRef.current?.destroy();
    chartRef.current = new Chart(canvasRef.current, {
      type: "bar",
      data: {
        labels: rows.map((row) => row.shortLabel),
        datasets: [
          {
            data: rows.map((row) => row.value),
            backgroundColor: rows.map((row) =>
              row.value < 0 ? "#59c8e8" : "#435fc5",
            ),
            borderRadius: 8,
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label(context) {
                return formatFinancialValue(context.parsed.y);
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: theme.text },
          },
          y: {
            grid: { color: theme.grid },
            ticks: {
              color: theme.text,
              callback(value) {
                return `Rs ${Number(value).toLocaleString("en-IN")}`;
              },
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [rows, themeVersion]);

  return (
    <div className="table-responsive px-3 pb-2">
      <div
        style={{
          height: isMobile ? 220 : 170,
          minWidth: isMobile ? 300 : 320,
          position: "relative",
        }}
      >
        <canvas aria-label="Cash flow chart" ref={canvasRef} />
      </div>
    </div>
  );
}

function useChartThemeVersion() {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setVersion((current) => current + 1);
    });

    observer.observe(document.documentElement, {
      attributeFilter: ["data-theme", "data-bs-theme"],
      attributes: true,
    });

    return () => observer.disconnect();
  }, []);

  return version;
}

function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }

    const mediaQuery = window.matchMedia(query);
    const handleChange = () => setMatches(mediaQuery.matches);

    handleChange();
    addMediaListener(mediaQuery, handleChange);

    return () => removeMediaListener(mediaQuery, handleChange);
  }, [query]);

  return matches;
}

function addMediaListener(mediaQuery, handler) {
  if (typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", handler);
    return;
  }

  mediaQuery.addListener?.(handler);
}

function removeMediaListener(mediaQuery, handler) {
  if (typeof mediaQuery.removeEventListener === "function") {
    mediaQuery.removeEventListener("change", handler);
    return;
  }

  mediaQuery.removeListener?.(handler);
}

function getChartThemeColors() {
  if (typeof window === "undefined") {
    return {
      bodyText: "#212529",
      border: "#dee2e6",
      grid: "rgba(108, 117, 125, 0.22)",
      text: "#6c757d",
      tooltipBg: "#ffffff",
    };
  }

  const styles = window.getComputedStyle(document.documentElement);
  const isDark =
    document.documentElement.dataset.theme === "dark" ||
    document.documentElement.dataset.bsTheme === "dark";
  const pageText = styles.getPropertyValue("--foreground").trim();
  const pageMuted = styles.getPropertyValue("--muted").trim();
  const pagePanel = styles.getPropertyValue("--panel").trim();
  const pageLine = styles.getPropertyValue("--line").trim();

  return {
    bodyText:
      (isDark && pageText) ||
      styles.getPropertyValue("--bs-body-color").trim() ||
      "#212529",
    border:
      (isDark && pageLine) ||
      styles.getPropertyValue("--bs-border-color").trim() ||
      "#dee2e6",
    grid:
      (isDark && "rgba(191, 204, 218, 0.14)") ||
      styles.getPropertyValue("--bs-border-color-translucent").trim() ||
      "rgba(108, 117, 125, 0.22)",
    text:
      (isDark && pageMuted) ||
      styles.getPropertyValue("--bs-secondary-color").trim() ||
      "#6c757d",
    tooltipBg:
      (isDark && pagePanel) ||
      styles.getPropertyValue("--bs-body-bg").trim() ||
      "#ffffff",
  };
}

function QuarterlyResultsChart({ columns, rows }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const chartData = useMemo(() => {
    const sales = rows.find(
      (row) => row.label === "Sales" || row.label === "Revenue",
    );
    const netProfit = rows.find((row) => row.label === "Net Profit");
    const eps = rows.find((row) => row.label === "EPS in Rs");

    return {
      labels: columns.map((column) => column.label),
      sales: columns.map((column) => Number(sales?.values[column.key])),
      netProfit: columns.map((column) => Number(netProfit?.values[column.key])),
      eps: columns.map((column) => Number(eps?.values[column.key])),
    };
  }, [columns, rows]);

  useEffect(() => {
    if (!canvasRef.current || !chartData.labels.length) {
      return undefined;
    }

    const theme = getChartThemeColors();

    chartRef.current?.destroy();
    chartRef.current = new Chart(canvasRef.current, {
      data: {
        labels: chartData.labels,
        datasets: [
          {
            type: "bar",
            label: "Sales",
            data: chartData.sales,
            backgroundColor: "#5a71d6",
            borderRadius: 8,
            barPercentage: 0.48,
            categoryPercentage: 0.58,
            yAxisID: "amount",
            order: 2,
          },
          {
            type: "bar",
            label: "Net Profit",
            data: chartData.netProfit,
            backgroundColor: "#56a77d",
            borderRadius: 8,
            barPercentage: 0.48,
            categoryPercentage: 0.58,
            yAxisID: "amount",
            order: 2,
          },
          {
            type: "line",
            label: "EPS",
            data: chartData.eps,
            borderColor: "#ff7f16",
            backgroundColor: "#ff7f16",
            borderWidth: 3,
            pointBackgroundColor: "#ffffff",
            pointBorderColor: "#ff7f16",
            pointBorderWidth: 3,
            pointRadius: 4,
            tension: 0.35,
            yAxisID: "eps",
            order: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          intersect: false,
          mode: "index",
        },
        plugins: {
          legend: {
            align: "center",
            labels: {
              boxWidth: 14,
              boxHeight: 14,
              color: theme.text,
              font: { size: 12, weight: "600" },
            },
            position: "top",
          },
          tooltip: {
            backgroundColor: theme.tooltipBg,
            bodyColor: theme.bodyText,
            borderColor: theme.border,
            borderWidth: 1,
            padding: 10,
            titleColor: theme.bodyText,
            callbacks: {
              label(context) {
                const value = Number(context.parsed.y);

                if (!Number.isFinite(value)) {
                  return context.dataset.label;
                }

                return `${context.dataset.label}: ${value.toLocaleString(
                  "en-IN",
                  { maximumFractionDigits: 2 },
                )}`;
              },
            },
          },
        },
        scales: {
          amount: {
            beginAtZero: true,
            position: "left",
            grid: { color: theme.grid },
            ticks: {
              color: theme.text,
              callback(value) {
                return Number(value).toLocaleString("en-IN");
              },
            },
          },
          eps: {
            beginAtZero: true,
            position: "right",
            grid: { drawOnChartArea: false },
            ticks: { color: theme.text },
          },
          x: {
            grid: { display: false },
            ticks: { color: theme.text },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [chartData]);

  return (
    <div className="table-responsive px-3 pb-3">
      <div style={{ height: 360, minWidth: 560, position: "relative" }}>
        <canvas aria-label="Quarterly financial chart" ref={canvasRef} />
      </div>
    </div>
  );
}

function BalanceSheetChart({ columns, rows }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const options = rows.filter((row) =>
    [
      "Equity Capital",
      "Reserves",
      "Deposits",
      "Borrowings",
      "Other Liabilities",
      "Total Liabilities",
      "Fixed Assets",
      "Investments",
      "Other Assets",
      "Total Assets",
    ].includes(row.label),
  );
  const [activeLabel, setActiveLabel] = useState(
    options[0]?.label || "Total Assets",
  );
  const chartData = useMemo(() => {
    const activeRow =
      rows.find((row) => row.label === activeLabel) || options[0];

    return {
      labels: columns.map((column) => column.label),
      values: columns.map((column) => Number(activeRow?.values[column.key])),
    };
  }, [activeLabel, columns, options, rows]);

  useEffect(() => {
    if (!canvasRef.current || !chartData.labels.length) {
      return undefined;
    }

    chartRef.current?.destroy();
    chartRef.current = new Chart(canvasRef.current, {
      data: {
        labels: chartData.labels,
        datasets: [
          {
            type: "bar",
            label: activeLabel,
            data: chartData.values,
            backgroundColor: "rgba(44, 126, 245, 0.86)",
            borderColor: "#2c7ef5",
            borderWidth: 1,
            borderRadius: 6,
            yAxisID: "amount",
          },
        ],
      },
      options: getBalanceSheetChartOptions(),
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [chartData]);

  return (
    <div className="px-3 pb-3">
      <div className="table-responsive border-bottom mb-2">
        <div
          className="nav nav-tabs flex-nowrap border-0"
          style={{ minWidth: 720 }}
        >
          {options.map((option) => (
            <button
              className={`nav-link text-nowrap ${
                activeLabel === option.label ? "active" : ""
              }`}
              key={option.label}
              onClick={() => setActiveLabel(option.label)}
              type="button"
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="table-responsive">
        <div style={{ height: 360, minWidth: 560, position: "relative" }}>
          <canvas
            aria-label={`${activeLabel} balance sheet chart`}
            ref={canvasRef}
          />
        </div>
      </div>
    </div>
  );
}

function getBalanceSheetChartOptions() {
  const options = getFinancialChartOptions();

  return {
    ...options,
    plugins: {
      ...options.plugins,
      legend: {
        display: false,
      },
    },
  };
}

function ProfitLossChart({ columns, rows }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const chartData = useMemo(() => {
    const sales = rows.find((row) => row.label === "Sales");
    const netProfit = rows.find((row) => row.label === "Net Profit");
    const eps = rows.find((row) => row.label === "EPS");

    return {
      labels: columns.map((column) => column.label),
      sales: columns.map((column) => Number(sales?.values[column.key])),
      netProfit: columns.map((column) => Number(netProfit?.values[column.key])),
      eps: columns.map((column) => Number(eps?.values[column.key])),
    };
  }, [columns, rows]);

  useEffect(() => {
    if (!canvasRef.current || !chartData.labels.length) {
      return undefined;
    }

    chartRef.current?.destroy();
    chartRef.current = new Chart(canvasRef.current, {
      data: {
        labels: chartData.labels,
        datasets: [
          {
            type: "bar",
            label: "Revenue",
            data: chartData.sales,
            backgroundColor: "#5a71d6",
            borderRadius: 8,
            yAxisID: "amount",
            order: 2,
          },
          {
            type: "bar",
            label: "Net Profit",
            data: chartData.netProfit,
            backgroundColor: "#56a77d",
            borderRadius: 8,
            yAxisID: "amount",
            order: 2,
          },
          {
            type: "line",
            label: "EPS",
            data: chartData.eps,
            borderColor: "#ff7f16",
            backgroundColor: "#ff7f16",
            borderWidth: 3,
            pointBackgroundColor: "#ffffff",
            pointBorderColor: "#ff7f16",
            pointBorderWidth: 3,
            pointRadius: 4,
            tension: 0.35,
            yAxisID: "eps",
            order: 1,
          },
        ],
      },
      options: getFinancialChartOptions({ rightAxisTitle: "EPS" }),
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [chartData]);

  return (
    <div className="table-responsive px-3 pb-3">
      <div style={{ height: 360, minWidth: 560, position: "relative" }}>
        <canvas aria-label="Profit and loss chart" ref={canvasRef} />
      </div>
    </div>
  );
}

function getFinancialChartOptions({ rightAxisTitle } = {}) {
  const theme = getChartThemeColors();

  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      intersect: false,
      mode: "index",
    },
    plugins: {
      legend: {
        align: "center",
        labels: {
          boxWidth: 14,
          boxHeight: 14,
          color: theme.text,
          font: { size: 12, weight: "600" },
        },
        position: "top",
      },
      tooltip: {
        backgroundColor: theme.tooltipBg,
        bodyColor: theme.bodyText,
        borderColor: theme.border,
        borderWidth: 1,
        padding: 10,
        titleColor: theme.bodyText,
        callbacks: {
          label(context) {
            const value = Number(context.parsed.y);

            if (!Number.isFinite(value)) {
              return context.dataset.label;
            }

            return `${context.dataset.label}: ${value.toLocaleString("en-IN", {
              maximumFractionDigits: 2,
            })}`;
          },
        },
      },
    },
    scales: {
      amount: {
        beginAtZero: true,
        position: "left",
        grid: { color: theme.grid },
        ticks: {
          color: theme.text,
          callback(value) {
            return Number(value).toLocaleString("en-IN");
          },
        },
      },
      ...(rightAxisTitle
        ? {
            eps: {
              beginAtZero: true,
              position: "right",
              grid: { drawOnChartArea: false },
              title: {
                display: true,
                text: rightAxisTitle,
                color: theme.text,
              },
              ticks: { color: theme.text },
            },
          }
        : {}),
      x: {
        grid: { display: false },
        ticks: { color: theme.text },
      },
    },
  };
}

function buildStatementRows(config, rowLookup, columns) {
  return config.rows
    .map((definition) => {
      const source = definition.calculated
        ? null
        : findRow(rowLookup, definition.match);
      const values = definition.calculated
        ? calculateFinancialValues(definition.calculated, rowLookup, columns)
        : getFinancialValues(source, columns);

      return {
        ...definition,
        key: `${config.id}:${definition.label}`,
        values,
        percent:
          definition.calculated?.toLowerCase().includes("rate") ||
          definition.label.includes("%"),
      };
    })
    .filter((row) => Object.values(row.values).some((value) => value !== null));
}

function buildDirectFinancialRows(rows, columns) {
  return (Array.isArray(rows) ? rows : [])
    .filter(
      (row) => cleanFinancialLabel(row?.COLUMNNAME) && Number(row?.RID) !== 0,
    )
    .sort((a, b) => Number(a.rowno) - Number(b.rowno))
    .map((row) => {
      const label = cleanFinancialLabel(row.COLUMNNAME);

      return {
        key: `direct:${label}`,
        label,
        values: getFinancialValues(row, columns),
        percent: label.includes("%"),
        strong: isStrongFinancialRow(label),
      };
    })
    .filter((row) => Object.values(row.values).some((value) => value !== null));
}

function getActiveStatementConfig(config, rowLookup) {
  if (
    config.id === "quarterly-results" &&
    isBankQuarterlyStatement(rowLookup)
  ) {
    return {
      ...config,
      rows: bankQuarterlyRows,
    };
  }

  if (config.id === "profit-loss" && isBankProfitLossStatement(rowLookup)) {
    return {
      ...config,
      rows: bankProfitLossRows,
    };
  }

  return config;
}

function buildCashFlowRows(statementRows) {
  const cashFlowRows = statementRows?.["cash-flow"] || [];

  if (cashFlowRows.length && cashFlowRows[0]?.yearmonth) {
    return buildDirectCashFlowRows(cashFlowRows);
  }

  const cashFlowLookup = buildRowLookup(cashFlowRows);
  const cashFlowColumns = getFinancialColumns(cashFlowRows);
  const latestCashFlowColumn = cashFlowColumns[cashFlowColumns.length - 1]?.key;

  if (latestCashFlowColumn) {
    const directRows = [
      {
        label: "Cash from Operating Activity",
        shortLabel: "Operating",
        value: valueFromFirstRow(cashFlowLookup, latestCashFlowColumn, [
          "Cash from Operating Activity",
          "Net Cash from Operating Activities",
        ]),
        children: buildCashFlowChildRows(
          cashFlowLookup,
          latestCashFlowColumn,
          "Cash from Operating Activity",
        ),
      },
      {
        label: "Cash from Investing Activity",
        shortLabel: "Investing",
        value: valueFromFirstRow(cashFlowLookup, latestCashFlowColumn, [
          "Cash from Investing Activity",
          "Net Cash Used in Investing Activities",
        ]),
        children: buildCashFlowChildRows(
          cashFlowLookup,
          latestCashFlowColumn,
          "Cash from Investing Activity",
        ),
      },
      {
        label: "Cash from Financing Activity",
        shortLabel: "Financing",
        value: valueFromFirstRow(cashFlowLookup, latestCashFlowColumn, [
          "Cash from Financing Activity",
          "Net Cash Used in Financing Activities",
        ]),
        children: buildCashFlowChildRows(
          cashFlowLookup,
          latestCashFlowColumn,
          "Cash from Financing Activity",
        ),
      },
      {
        label: "Net Cash Flow",
        shortLabel: "Net Cash Flow",
        value: valueFromFirstRow(cashFlowLookup, latestCashFlowColumn, [
          "Net Cash Flow",
          "Net Inc/Dec In Cash And Cash Equivalents",
        ]),
        showInList: false,
      },
    ].filter((row) => Number.isFinite(row.value));

    if (directRows.length) {
      return directRows;
    }
  }

  const profitLossRows = statementRows?.["profit-loss"] || [];
  const balanceRows = statementRows?.["balance-sheet"] || [];
  const profitLossLookup = buildRowLookup(profitLossRows);
  const balanceLookup = buildRowLookup(balanceRows);
  const balanceColumns = getFinancialColumns(balanceRows);
  const latest = balanceColumns[balanceColumns.length - 1]?.key;
  const previous = balanceColumns[balanceColumns.length - 2]?.key;

  if (!latest || !previous) {
    return [];
  }

  const operating = valueFromFirstRow(profitLossLookup, latest, [
    "Reported Net Profit",
    "Reported Profit After Tax",
  ]);
  const investing = getFinancialDelta(balanceLookup, latest, previous, [
    "Investments",
  ]);
  const financing = getFinancialDelta(balanceLookup, latest, previous, [
    "Borrowings",
    "Total Debt",
  ]);
  const netCashFlow = [operating, investing, financing].every(Number.isFinite)
    ? operating + investing + financing
    : null;

  return [
    {
      label: "Cash from Operating Activity",
      shortLabel: "Operating",
      value: operating,
    },
    {
      label: "Cash from Investing Activity",
      shortLabel: "Investing",
      value: investing,
    },
    {
      label: "Cash from Financing Activity",
      shortLabel: "Financing",
      value: financing,
    },
    {
      label: "Net Cash Flow",
      shortLabel: "Net Cash Flow",
      value: netCashFlow,
      showInList: false,
    },
  ].filter((row) => Number.isFinite(row.value));
}

function buildDirectCashFlowRows(rows) {
  const latest = [...rows].sort(
    (a, b) => Number(b.yearmonth) - Number(a.yearmonth),
  )[0];

  if (!latest) {
    return [];
  }

  return [
    {
      label: "Cash from Operating Activity",
      shortLabel: "Operating",
      value: getObjectNumber(latest, [
        "Net Cash from Operating Activities",
        "Cash Flow before Extraordinary Items",
      ]),
      children: buildDirectCashFlowChildRows(
        latest,
        "Cash from Operating Activity",
      ),
    },
    {
      label: "Cash from Investing Activity",
      shortLabel: "Investing",
      value: getObjectNumber(latest, [
        "Net Cash used in Investing Activities",
        "Net Cash from Investing Activities",
      ]),
      children: buildDirectCashFlowChildRows(
        latest,
        "Cash from Investing Activity",
      ),
    },
    {
      label: "Cash from Financing Activity",
      shortLabel: "Financing",
      value: getObjectNumber(latest, [
        "Net Cash used in Financing Activities",
        "Net Cash from Financing Activities",
      ]),
      children: buildDirectCashFlowChildRows(
        latest,
        "Cash from Financing Activity",
      ),
    },
    {
      label: "Net Cash Flow",
      shortLabel: "Net Cash Flow",
      value: getObjectNumber(latest, [
        "Net Inc./(Dec.) in Cash and Cash Equivalent",
        "Net Inc/Dec In Cash And Cash Equivalents",
      ]),
      showInList: false,
    },
  ].filter((row) => Number.isFinite(row.value));
}

function buildCashFlowChildRows(rowLookup, columnKey, parentLabel) {
  return (cashFlowChildren[parentLabel] || [])
    .map((label) => {
      const row = findRow(rowLookup, [label]);
      const value = Number(row?.[columnKey]);

      if (!row || !Number.isFinite(value)) {
        return null;
      }

      return {
        label: cleanFinancialLabel(row.COLUMNNAME || label),
        value,
      };
    })
    .filter(Boolean);
}

function buildDirectCashFlowChildRows(source, parentLabel) {
  return (cashFlowChildren[parentLabel] || [])
    .map((label) => {
      const key = Object.keys(source || {}).find(
        (item) =>
          normalizeFinancialName(item) === normalizeFinancialName(label),
      );
      const value = Number(source?.[key]);

      if (!key || !Number.isFinite(value)) {
        return null;
      }

      return {
        label: cleanFinancialLabel(key),
        value,
      };
    })
    .filter(Boolean);
}

function getObjectNumber(source, keys) {
  for (const key of keys) {
    const value = Number(source?.[key]);

    if (Number.isFinite(value)) {
      return value;
    }
  }

  return null;
}

function getFinancialDelta(rowLookup, latestKey, previousKey, labels) {
  const row = findRow(rowLookup, labels);
  const latest = Number(row?.[latestKey]);
  const previous = Number(row?.[previousKey]);

  return Number.isFinite(latest) && Number.isFinite(previous)
    ? latest - previous
    : null;
}

function buildRowLookup(rows) {
  return (Array.isArray(rows) ? rows : []).map((row) => ({
    ...row,
    normalizedName: normalizeFinancialName(row.COLUMNNAME),
  }));
}

function findRow(rows, labels = []) {
  return labels
    .map(normalizeFinancialName)
    .map((label) => rows.find((row) => row.normalizedName === label))
    .find(Boolean);
}

function getFinancialColumns(rows) {
  const first = Array.isArray(rows) ? rows.find(Boolean) : null;

  if (!first) {
    return [];
  }

  return Object.keys(first)
    .filter((key) => /^Y\d{6}$/.test(key))
    .sort()
    .map((key) => ({ key, label: formatFinancialPeriod(key) }));
}

function getFinancialValues(row, columns) {
  return columns.reduce((values, column) => {
    values[column.key] = row ? Number(row[column.key]) : null;
    return values;
  }, {});
}

function calculateFinancialValues(type, rowLookup, columns) {
  const sales = findRow(rowLookup, [
    "Net Sales",
    "Sales Turnover",
    "Total Income",
    "Interest Earned",
  ]);
  const tax = findRow(rowLookup, ["Tax"]);
  const profitBeforeTax = findRow(rowLookup, ["PBDT", "Profit Before Tax"]);

  return columns.reduce((values, column) => {
    if (type === "opm") {
      const salesValue = Number(sales?.[column.key]);
      const profitValue = getCalculatedOperatingProfit(rowLookup, column.key);
      values[column.key] = salesValue ? (profitValue / salesValue) * 100 : null;
    } else if (type === "operatingProfit") {
      values[column.key] = getCalculatedOperatingProfit(rowLookup, column.key);
    } else if (type === "financingProfit") {
      values[column.key] = getCalculatedFinancingProfit(rowLookup, column.key);
    } else if (type === "financingMargin") {
      const revenueValue = getBankRevenueValue(rowLookup, column.key);
      const profitValue = getCalculatedFinancingProfit(rowLookup, column.key);
      values[column.key] = revenueValue
        ? (profitValue / revenueValue) * 100
        : null;
    } else if (type === "bankProfitLossExpenses") {
      values[column.key] = getCalculatedBankProfitLossExpenses(
        rowLookup,
        column.key,
      );
    } else if (type === "bankProfitLossFinancingProfit") {
      values[column.key] = getCalculatedBankProfitLossFinancingProfit(
        rowLookup,
        column.key,
      );
    } else if (type === "bankProfitLossFinancingMargin") {
      const revenueValue = getBankRevenueValue(rowLookup, column.key);
      const profitValue = getCalculatedBankProfitLossFinancingProfit(
        rowLookup,
        column.key,
      );
      values[column.key] = revenueValue
        ? (profitValue / revenueValue) * 100
        : null;
    } else if (type === "bankProfitBeforeTax") {
      values[column.key] = getCalculatedBankProfitBeforeTax(
        rowLookup,
        column.key,
      );
    } else if (type === "bankProfitLossTaxRate") {
      values[column.key] = getCalculatedBankProfitLossTaxRate(
        rowLookup,
        column.key,
      );
    } else if (type === "dividendPayout") {
      values[column.key] = getCalculatedDividendPayout(rowLookup, column.key);
    } else if (type === "profitBeforeTax") {
      values[column.key] = getCalculatedProfitBeforeTax(rowLookup, column.key);
    } else if (type === "taxRate") {
      const taxValue = Number(tax?.[column.key]);
      const pbtValue =
        getCalculatedProfitBeforeTax(rowLookup, column.key) ||
        Number(profitBeforeTax?.[column.key]);
      values[column.key] = pbtValue ? (taxValue / pbtValue) * 100 : null;
    } else if (type === "otherLiabilities") {
      values[column.key] = isBankFinancialStatement(rowLookup)
        ? valueFromFirstRow(rowLookup, column.key, [
            "Other Liabilities & Provisions",
            "Other Liabilities",
          ])
        : sumFinancialRows(rowLookup, column.key, [
            "Other Liabilities",
            "Total Current Liabilities & Provisions",
          ]);
    } else if (type === "totalLiabilities") {
      values[column.key] = isBankFinancialStatement(rowLookup)
        ? valueFromFirstRow(rowLookup, column.key, ["Total Liabilities"])
        : sumFinancialRows(rowLookup, column.key, [
            "Share Capital",
            "Reserves Total",
            "Total Debt",
          ]) +
          calculateFinancialValues("otherLiabilities", rowLookup, [column])[
            column.key
          ];
    } else if (type === "otherAssets") {
      values[column.key] = isBankFinancialStatement(rowLookup)
        ? valueFromFirstRow(rowLookup, column.key, ["Other Assets"])
        : sumFinancialRows(rowLookup, column.key, [
            "Total Current Assets",
            "Net Deferred Tax",
            "Other Assets",
          ]);
    } else if (type === "totalAssets") {
      values[column.key] = isBankFinancialStatement(rowLookup)
        ? valueFromFirstRow(rowLookup, column.key, ["Total Assets"])
        : sumFinancialRows(rowLookup, column.key, [
            "Net Block",
            "Capital Work in Progress",
            "Investments",
          ]) +
          calculateFinancialValues("otherAssets", rowLookup, [column])[
            column.key
          ];
    }

    return values;
  }, {});
}

function isBankFinancialStatement(rowLookup) {
  return Boolean(
    findRow(rowLookup, ["Deposits", "Advances", "Interest Earned"]),
  );
}

function isBankProfitLossStatement(rowLookup) {
  return Boolean(
    findRow(rowLookup, ["Interest Earned"]) &&
    findRow(rowLookup, ["Interest expended", "Interest  expended"]) &&
    findRow(rowLookup, ["Total Expenditure"]),
  );
}

function isBankQuarterlyStatement(rowLookup) {
  return (
    isBankFinancialStatement(rowLookup) ||
    Boolean(
      findRow(rowLookup, ["Net Sales", "Total Income"]) &&
      findRow(rowLookup, ["Interest", "Interest Expended"]) &&
      findRow(rowLookup, ["Total Expenditure"]),
    )
  );
}

function isStrongFinancialRow(label) {
  const normalized = normalizeFinancialName(label);

  return [
    "total income",
    "total expenditure",
    "reported net profit",
    "adjusted net profit",
    "balance carried forward to balance sheet",
  ].includes(normalized);
}

function valueFromFirstRow(rowLookup, columnKey, labels) {
  const row = findRow(rowLookup, labels);
  const value = Number(row?.[columnKey]);

  return Number.isFinite(value) ? value : null;
}

function sumFinancialRows(rowLookup, columnKey, labels) {
  const values = labels.map((label) =>
    Number(findRow(rowLookup, [label])?.[columnKey]),
  );

  return values.every(Number.isFinite)
    ? values.reduce((total, value) => total + value, 0)
    : null;
}

function getCalculatedOperatingProfit(rowLookup, columnKey) {
  const salesValue = Number(
    findRow(rowLookup, ["Net Sales", "Sales Turnover", "Total Income"])?.[
      columnKey
    ],
  );
  const expenseValue = Number(
    findRow(rowLookup, ["Total Expenditure"])?.[columnKey],
  );

  return Number.isFinite(salesValue) && Number.isFinite(expenseValue)
    ? salesValue - expenseValue
    : null;
}

function getBankRevenueValue(rowLookup, columnKey) {
  return valueFromFirstRow(rowLookup, columnKey, [
    "Net Sales",
    "Sales Turnover",
    "Total Income",
    "Interest Earned",
  ]);
}

function getCalculatedFinancingProfit(rowLookup, columnKey) {
  const revenueValue = getBankRevenueValue(rowLookup, columnKey);
  const interestValue = valueFromFirstRow(rowLookup, columnKey, [
    "Interest",
    "Interest Expended",
  ]);
  const expenseValue = valueFromFirstRow(rowLookup, columnKey, [
    "Total Expenditure",
  ]);

  return [revenueValue, interestValue, expenseValue].every(Number.isFinite)
    ? revenueValue - interestValue - expenseValue
    : null;
}

function getCalculatedBankProfitLossExpenses(rowLookup, columnKey) {
  const employee = valueFromFirstRow(rowLookup, columnKey, [
    "Payments to/Provisions for Employees",
  ]);
  const operating = valueFromFirstRow(rowLookup, columnKey, [
    "Operating Expenses & Administrative Expenses",
    "Operating  Expenses & Administrative Expenses",
  ]);
  const other = valueFromFirstRow(rowLookup, columnKey, [
    "Other Expenses, Provisions & Contingencies",
  ]);

  if (![employee, operating, other].every(Number.isFinite)) {
    return null;
  }

  return employee + operating + other;
}

function getCalculatedBankProfitLossFinancingProfit(rowLookup, columnKey) {
  const revenue = getBankRevenueValue(rowLookup, columnKey);
  const interest = valueFromFirstRow(rowLookup, columnKey, [
    "Interest expended",
    "Interest  expended",
  ]);
  const expenses = getCalculatedBankProfitLossExpenses(rowLookup, columnKey);

  return [revenue, interest, expenses].every(Number.isFinite)
    ? revenue - interest - expenses
    : null;
}

function getCalculatedBankProfitBeforeTax(rowLookup, columnKey) {
  const netProfit = valueFromFirstRow(rowLookup, columnKey, [
    "Reported Net Profit",
  ]);
  const tax = valueFromFirstRow(rowLookup, columnKey, [
    "Provision for Tax",
    "Tax",
  ]);
  const fringeBenefitTax = valueFromFirstRow(rowLookup, columnKey, [
    "Fringe Benefit tax",
  ]);
  const deferredTax = valueFromFirstRow(rowLookup, columnKey, ["Deferred Tax"]);

  if (!Number.isFinite(netProfit)) {
    return null;
  }

  return (
    netProfit +
    (Number.isFinite(tax) ? tax : 0) +
    (Number.isFinite(fringeBenefitTax) ? fringeBenefitTax : 0) +
    (Number.isFinite(deferredTax) ? deferredTax : 0)
  );
}

function getCalculatedBankProfitLossTaxRate(rowLookup, columnKey) {
  const profitBeforeTax = getCalculatedBankProfitBeforeTax(
    rowLookup,
    columnKey,
  );
  const tax = valueFromFirstRow(rowLookup, columnKey, [
    "Provision for Tax",
    "Tax",
  ]);
  const fringeBenefitTax = valueFromFirstRow(rowLookup, columnKey, [
    "Fringe Benefit tax",
  ]);
  const deferredTax = valueFromFirstRow(rowLookup, columnKey, ["Deferred Tax"]);
  const totalTax =
    (Number.isFinite(tax) ? tax : 0) +
    (Number.isFinite(fringeBenefitTax) ? fringeBenefitTax : 0) +
    (Number.isFinite(deferredTax) ? deferredTax : 0);

  return Number.isFinite(profitBeforeTax) && profitBeforeTax
    ? (totalTax / profitBeforeTax) * 100
    : null;
}

function getCalculatedDividendPayout(rowLookup, columnKey) {
  const dividendPerShare = valueFromFirstRow(rowLookup, columnKey, [
    "Dividend Per Share(Rs)",
  ]);
  const eps = valueFromFirstRow(rowLookup, columnKey, [
    "Earnings Per Share-Unit Curr",
    "EPS (Unit Curr.)",
  ]);

  return Number.isFinite(dividendPerShare) && Number.isFinite(eps) && eps
    ? (dividendPerShare / eps) * 100
    : null;
}

function getCalculatedProfitBeforeTax(rowLookup, columnKey) {
  const rawValue = valueFromFirstRow(rowLookup, columnKey, [
    "Profit Before Tax",
    "PBDT",
  ]);

  if (Number.isFinite(rawValue)) {
    return rawValue;
  }

  const operatingProfitValue = getCalculatedOperatingProfit(
    rowLookup,
    columnKey,
  );
  const otherIncomeValue = Number(
    findRow(rowLookup, ["Other Income"])?.[columnKey],
  );
  const interestValue = Number(findRow(rowLookup, ["Interest"])?.[columnKey]);
  const depreciationValue = Number(
    findRow(rowLookup, ["Depreciation"])?.[columnKey],
  );

  return [
    operatingProfitValue,
    otherIncomeValue,
    interestValue,
    depreciationValue,
  ].every(Number.isFinite)
    ? operatingProfitValue +
        otherIncomeValue -
        interestValue -
        depreciationValue
    : null;
}

function formatFinancialPeriod(key) {
  const value = String(key || "").replace(/^Y/, "");
  const year = value.slice(0, 4);
  const month = Number(value.slice(4, 6));
  const monthName = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sept",
    "Oct",
    "Nov",
    "Dec",
  ][month - 1];

  return monthName && year ? `${monthName} ${year}` : key;
}

function formatFinancialValue(value, percent = false) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return `${number.toLocaleString("en-IN", {
    maximumFractionDigits: percent ? 0 : 2,
  })}${percent ? "%" : ""}`;
}

function cleanFinancialLabel(value) {
  const label = String(value || "")
    .replace(/\s+/g, " ")
    .trim();

  if (
    label
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/gi, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase() === "extra ordinary items"
  ) {
    return "Extra-ordinary Item";
  }

  return label;
}

function normalizeFinancialName(value) {
  return cleanFinancialLabel(value)
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}
