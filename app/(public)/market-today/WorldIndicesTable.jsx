"use client";

import { CommonTable } from "../../../components/CommonTable";
import Link from "next/link";

const numberFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatNumber(value) {
  if (value === null || value === undefined || value === "") return "—";

  const number = Number(value);
  return Number.isFinite(number) ? numberFormatter.format(number) : "—";
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.valueOf())) return "—";

  return date
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(/ /g, "-");
}

function normalizeWorldIndex(row) {
  return {
    ...row,
    name: row.name ?? row.indexname ?? row.IndexName ?? "",
    country: row.country ?? row.Country ?? "—",
    last: row.last ?? row.close ?? row.Close,
    change: row.change ?? row.Chg ?? row.PriceDiff,
    percent: row.percent ?? row.PChg ?? row.perchg,
    previousClose: row.previousClose ?? row.PrevClose ?? row.Prev_Close,
    updatedAt: row.updatedAt ?? row.date ?? row.upd_time ?? row.Upd_Time,
  };
}

function ChangeValue({ value, percent = false }) {
  const number = Number(value);
  const formattedValue = formatNumber(value);

  return (
    <span
      className={
        number < 0
          ? "text-danger"
          : number > 0
            ? "text-success"
            : "text-secondary"
      }
    >
      {formattedValue === "—" || !percent
        ? formattedValue
        : `${formattedValue}%`}
    </span>
  );
}

export function WorldIndicesTable({ rows = [], compact = false }) {
  // Spacing, headers and value styles match the screener page table
  // (components/market-mover-data-table.jsx)
  const headerClass =
    "text-end text-nowrap py-2 px-2 text-body-emphasis fw-normal";
  const cellClass = "py-2 px-2 text-end text-nowrap";
  const columns = [
    {
      key: "name",
      cellTag: "th",
      title: <span className="text-body-emphasis">Index</span>,
      headerClassName: "text-start text-nowrap py-2 px-3 align-bottom",
      cellClassName: "py-3 px-3 text-start text-nowrap fw-bold",
      render: (index) => (
        <span
          className="d-inline-block text-truncate align-middle primary-hover"
          style={{ maxWidth: "80px" }}
          title={index.name || "-"}
        >
          {index.name || "-"}
        </span>
      ),
    },
    {
      key: "country",
      title: "Country",
      headerClassName: headerClass,
      cellClassName: cellClass,
      render: (index) => index.country || "—",
    },
    {
      key: "updatedAt",
      title: "Date",
      headerClassName: headerClass,
      cellClassName: cellClass,
      render: (index) => formatDate(index.updatedAt),
    },
    {
      key: "last",
      title: "Close",
      headerClassName: headerClass,
      cellClassName: cellClass,
      render: (index) => formatNumber(index.last),
    },
    {
      key: "change",
      title: "Change",
      headerClassName: headerClass,
      cellClassName: cellClass,
      render: (index) => (
        <span
          className={Number(index.change) < 0 ? "text-danger" : "text-success"}
        >
          {Number(index.change) > 0 ? "+" : ""}
          {formatNumber(index.change)}
        </span>
      ),
    },
    {
      key: "percent",
      title: "Chg. %",
      headerClassName: headerClass,
      cellClassName: cellClass,
      render: (index) => <ChangeValue value={index.percent} percent />,
    },
    {
      key: "previousClose",
      title: "Prev. close",
      headerClassName: headerClass,
      cellClassName: cellClass,
      render: (index) => formatNumber(index.previousClose),
    },
  ];
  const shownColumns = compact
    ? columns.filter((column) =>
        ["name", "last", "change", "percent"].includes(column.key),
      )
    : columns;
  // Last column gets the screener's wider right edge
  const desktopColumns = shownColumns.slice(1).map((column, index, list) => {
    const edge = index === list.length - 1 ? " pe-3" : "";
    return {
      ...column,
      headerClassName: `d-none d-md-table-cell ${column.headerClassName}${edge}`,
      cellClassName: `d-none d-md-table-cell ${column.cellClassName}${edge}`,
    };
  });
  // One table for all sizes, like the screener page: on mobile only the index
  // and its close (with change and % below) show
  const visibleColumns = [
    shownColumns[0],
    {
      key: "mobileClose",
      title: <span className="fw-bold">Close</span>,
      headerClassName: "d-md-none text-end text-nowrap py-2 px-3",
      cellClassName: "d-md-none py-2 px-3 text-end text-nowrap",
      render: (index) => {
        const change = Number(index.change);
        const color =
          change < 0 ? "danger" : change > 0 ? "success" : "secondary";

        return (
          <span className="d-flex w-100 flex-column align-items-end">
            <span>{formatNumber(index.last)}</span>
            <span className={`small text-${color}`}>
              {formatNumber(index.change)} ({formatNumber(index.percent)}%)
            </span>
          </span>
        );
      },
    },
    ...desktopColumns,
  ];

  return (
    <section className={compact ? "h-100" : "my-4"}>
      <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
        <span className="text-decoration-none text-body-emphasis title-link">
          {compact ? (
            <h3 className="h5 fw-bold mb-0 text-body-emphasis">
              World Indices
              <i className="fa-solid fa-chevron-right ms-1 fa-xs text-muted" />
            </h3>
          ) : (
            <h2 className="fs-4 fw-bold mb-0 text-body-emphasis">
              World Indices
              <i className="fa-solid fa-chevron-right ms-1 fa-xs text-muted" />
            </h2>
          )}
        </span>
      </div>

      <CommonTable
        columns={visibleColumns}
        data={rows.map((row, index) => ({
          ...normalizeWorldIndex(row),
          id: row.id || row.name || row.indexname || index,
        }))}
        caption="World indices market performance"
        emptyTitle="World indices data is temporarily unavailable"
        emptyMessage="Please try again shortly."
        tableClassName="small screener-stock-table mb-0"
        containerClassName="border-0"
        containerStyle={{ "--bs-border-radius-lg": "0.5rem" }}
        scrollable={false}
      />
    </section>
  );
}
