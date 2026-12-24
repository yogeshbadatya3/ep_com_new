"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";

// Only shown after the "Chart" toggle, so chart.js loads on demand
const PriceHistoryChart = dynamic(() => import("./price-history-chart"), {
  ssr: false,
  loading: () => <div style={{ height: 245 }} aria-busy="true" />,
});

export default function HistoricalDataViewToggle({
  columns,
  rows,
  fullDataHref,
}) {
  const [view, setView] = useState("table");
  const isChart = view === "chart";

  return (
    <div className="h-100 d-flex flex-column">
      <div className="d-flex align-items-start justify-content-between gap-3 px-3 py-3 flex-shrink-0">
        <h3 className="h6 fw-bold mb-0 text-body-emphasis">Historical Data</h3>
        <div className="btn-group btn-group-sm" role="group" aria-label="Historical Data view">
          <button
            className={`btn ${!isChart ? "btn-primary" : "btn-outline-primary"}`}
            type="button"
            onClick={() => setView("table")}
          >
            Table
          </button>
          <button
            className={`btn ${isChart ? "btn-primary" : "btn-outline-primary"}`}
            type="button"
            onClick={() => setView("chart")}
          >
            Chart
          </button>
        </div>
      </div>
      {isChart ? (
        <div className="p-3 flex-grow-1 d-flex flex-column">
          <PriceHistoryChart rows={rows} />
        </div>
      ) : (
        <HistoricalDataTable columns={columns} rows={rows} />
      )}
      {/* Both views: link to the full historical data page */}
      {fullDataHref ? (
        <div className="border-top px-3 py-2 mt-auto flex-shrink-0 text-end">
          <Link
            href={fullDataHref}
            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-2"
          >
            <i className="fa-solid fa-download" aria-hidden="true" />
            Download Full Data
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function HistoricalDataTable({ columns, rows }) {
  if (!rows?.length) {
    return (
      <div className="border-top flex-grow-1 d-flex align-items-center justify-content-center p-4 text-center">
        <div>
          <h4 className="h6 fw-bold mb-1 text-body-emphasis">
            No Price History
          </h4>
          <p className="small text-secondary mb-0">
            Price history is currently unavailable.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="table-responsive overflow-auto flex-grow-1 border-top">
      <table className="table table-sm table-hover table-striped table-borderless align-middle mb-0 small" style={{ minWidth: 760 }}>
        <thead>
          <tr>
            {columns.map((column, index) => {
              const isDateColumn = index === 0;

              return (
                <th
                  className={`${column.headerClassName || "px-3 py-3"} ${
                    isDateColumn
                      ? "position-sticky start-0 bg-body border-end"
                      : ""
                  }`.trim()}
                  key={column.key}
                  scope="col"
                  style={isDateColumn ? { zIndex: 2 } : undefined}
                >
                  {column.title}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={row.id || row.date || rowIndex}>
              {columns.map((column, columnIndex) => {
                const isDateColumn = columnIndex === 0;
                const cellClassName =
                  row[column.cellClassNameKey] ||
                  column.cellClassName ||
                  "px-3 py-2";

                return (
                  <td
                    className={`${cellClassName} ${
                      isDateColumn
                        ? "position-sticky start-0 border-end"
                        : ""
                    }`.trim()}
                    key={column.key}
                    style={isDateColumn ? { zIndex: 1 } : undefined}
                  >
                    {row[column.key] ?? "-"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
