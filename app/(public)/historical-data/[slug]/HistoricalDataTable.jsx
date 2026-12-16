"use client";

import { useMemo, useState } from "react";
import { CommonTable } from "../../../../components/CommonTable";

function formatNumber(value, digits = 2) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(number);
}

function formatVolume(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN").format(number);
}

// function formatSignedNumber(value) {
//   const number = Number(value);

//   if (!Number.isFinite(number)) {
//     return "—";
//   }

//   return `${number > 0 ? "+" : ""}${formatNumber(number)}`;
// }

function getChangeClass(value) {
  const number = Number(value);

  if (number > 0) {
    return "text-success";
  }

  if (number < 0) {
    return "text-danger";
  }

  return "text-secondary";
}

function formatTableDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(/ /g, "-");
}

export default function HistoricalDataTable({
  rows = [],
  currentPage = 1,
  totalPages = 1,
  totalRecords = 0,
  perPage = 25,
  slug = "",
}) {
  const [sortConfig, setSortConfig] = useState(null);
  const [mobileMetricIndex, setMobileMetricIndex] = useState(0);

  function toggleSort(key) {
    setSortConfig((current) => ({
      key,
      direction:
        current?.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  }

  function getSortIcon(key) {
    if (sortConfig?.key !== key) {
      return "↕";
    }

    return sortConfig.direction === "asc" ? "↑" : "↓";
  }

  function getSortDirection(key) {
    if (sortConfig?.key !== key) {
      return "ascending";
    }

    return sortConfig.direction === "asc" ? "descending" : "ascending";
  }

  /*
   * Sort RAW values.
   */
  const sortedRows = useMemo(() => {
    if (!sortConfig) {
      return rows;
    }

    return [...rows].sort((a, b) => {
      const first = Number(a?.[sortConfig.key]);
      const second = Number(b?.[sortConfig.key]);

      const firstValid = Number.isFinite(first);
      const secondValid = Number.isFinite(second);

      if (!firstValid && !secondValid) {
        return 0;
      }

      if (!firstValid) {
        return 1;
      }

      if (!secondValid) {
        return -1;
      }

      return sortConfig.direction === "asc" ? first - second : second - first;
    });
  }, [rows, sortConfig]);

  /*
   * Mobile metrics.
   */
  const mobileMetrics = [
    {
      key: "price",
      label: "CMP",
      render: (row) => (
        <span className={getChangeClass(row?.changePercent)}>
          {formatNumber(row?.price)}
        </span>
      ),
    },
    {
      key: "changePercent",
      label: "Chg(%)",
      render: (row) => (
        <span className={getChangeClass(row?.changePercent)}>
          {formatNumber(row?.changePercent)}%
        </span>
      ),
    },
    {
      key: "open",
      label: "Open",
      render: (row) => formatNumber(row?.open),
    },
    {
      key: "high",
      label: "High",
      render: (row) => formatNumber(row?.high),
    },
    {
      key: "low",
      label: "Low",
      render: (row) => formatNumber(row?.low),
    },
    {
      key: "volume",
      label: "Volume",
      render: (row) => formatVolume(row?.volume),
    },
  ];

  const mobileMetric = mobileMetrics[mobileMetricIndex];

  const columns = useMemo(
    () => [
      {
        key: "date",
        title: "Date",
        headerClassName: "text-start text-nowrap py-2",
        cellClassName: "py-2 text-nowrap",
        render: (row) => formatTableDate(row?.date),
      },
      {
        key: "mobileMetric",
        title: (
          <button
            className="bg-transparent border-0 p-0 text-body-emphasis fw-bold"
            type="button"
            aria-label={`Showing ${mobileMetric.label}. Click to show the next column.`}
            onClick={() =>
              setMobileMetricIndex(
                (index) => (index + 1) % mobileMetrics.length,
              )
            }
          >
            <span className="me-1" aria-hidden="true">
              ‹›
            </span>
            {mobileMetric.label}
          </button>
        ),
        headerClassName:
          "d-md-none text-end text-nowrap py-2 text-body-emphasis fw-semibold",
        cellClassName: "d-md-none py-2 text-end text-nowrap",
        render: mobileMetric.render,
      },
      {
        key: "price",
        title: "CMP",
        headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2",
        cellClassName: "d-none d-md-table-cell py-2 text-end text-nowrap",
        render: (row) => (
          <span className={getChangeClass(row?.changePercent)}>
            {formatNumber(row?.price)}
          </span>
        ),
      },
      {
        key: "changePercent",
        title: (
          <button
            className="bg-transparent border-0 p-0 d-inline-flex align-items-center gap-1"
            type="button"
            onClick={() => toggleSort("changePercent")}
            aria-label={`Sort Chg(%) ${getSortDirection("changePercent")}`}
          >
            <span className="text-body-emphasis fw-semibold" aria-hidden="true">
              {getSortIcon("changePercent")}
            </span>
            <span>Chg(%)</span>
          </button>
        ),
        headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2",
        cellClassName: "d-none d-md-table-cell py-2 text-end text-nowrap",
        render: (row) => (
          <span className={getChangeClass(row?.changePercent)}>
            {formatNumber(row?.changePercent)}%
          </span>
        ),
      },
      {
        key: "open",
        title: "Open",
        headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2",
        cellClassName: "d-none d-md-table-cell py-2 text-end text-nowrap",
        render: (row) => formatNumber(row?.open),
      },
      {
        key: "high",
        title: "High",
        headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2",
        cellClassName: "d-none d-md-table-cell py-2 text-end text-nowrap",
        render: (row) => formatNumber(row?.high),
      },
      {
        key: "low",
        title: "Low",
        headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2",
        cellClassName: "d-none d-md-table-cell py-2 text-end text-nowrap",
        render: (row) => formatNumber(row?.low),
      },
      {
        key: "volume",
        title: "Volume",
        headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2",
        cellClassName: "d-none d-md-table-cell py-2 text-end text-nowrap",
        render: (row) => formatVolume(row?.volume),
      },
      // {
      //   key: "changePercent",
      //   title: "Chg(%)",
      //   headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2",
      //   cellClassName: "d-none d-md-table-cell py-2 text-end text-nowrap",
      //   render: (row) => (
      //     <span className={getChangeClass(row?.changePercent)}>
      //       {formatSignedNumber(row?.changePercent)}%
      //     </span>
      //   ),
      // },
    ],
    [mobileMetric],
  );

  const tableData = useMemo(() => {
    // return (Array.isArray(rows) ? rows : []).map((row, rowIndex) => ({
    return (Array.isArray(sortedRows) ? sortedRows : []).map(
      (row, rowIndex) => ({
        id: row?.id ?? `${row?.date || "date"}-${rowIndex}`,
        date: row?.date,
        price: row?.price,
        open: row?.open,
        high: row?.high,
        low: row?.low,
        volume: row?.volume,
        changePercent: row?.changePercent,
      }),
    );
    // }, [rows]);
  }, [sortedRows]);

  return (
    <>
      <div aria-label="Historical price data">
        <CommonTable
          columns={columns}
          data={tableData}
          caption="Historical price data"
          emptyTitle="No Historical Data"
          emptyMessage="Historical price data is currently unavailable."
          pagination={true}
          serverPagination={true}
          currentPage={currentPage}
          paginationTotalPages={totalPages}
          paginationTotalRecords={totalRecords}
          pageSize={perPage}
          pageSizeOptions={[25, 50, 100]}
          baseUrl={`/historical-data/${slug}`}
          tableClassName="small screener-stock-table"
          containerClassName="border-0 rounded-0"
          itemLabel="records"
          scrollable={false}
        />
      </div>
    </>
  );
}
