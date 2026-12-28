"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CommonTable } from "../../../components/CommonTable";
import { HomeAdBanner } from "../../../components/home-ad-banner";

const tabs = [
  // ["all", "All Indices"],
  ["NSE", "NSE Indices"],
  ["BSE", "BSE Indices"],
];

function formatNumber(value) {
  const number = Number(value);

  return Number.isFinite(number)
    ? new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(number)
    : "—";
}

// function formatSignedNumber(value) {
//   const number = Number(value);

//   if (!Number.isFinite(number)) return "—";

//   return `${number > 0 ? "+" : ""}${formatNumber(number)}`;
// }

// function formatPercent(value) {
//   const number = Number(value);

//   if (!Number.isFinite(number)) return "—";

//   return `${number > 0 ? "+" : ""}${formatNumber(number)}%`;
// }

function getChangeClass(value) {
  const number = Number(value);

  if (number > 0) return "text-success";
  if (number < 0) return "text-danger";

  return "text-muted";
}

function formatUpdatedAt(value) {
  if (!value) return "Update unavailable";

  const raw = String(value).trim();

  const date = new Date(
    /[zZ]|[+-]\d{2}:\d{2}$/.test(raw) ? raw : `${raw.replace(" ", "T")}+05:30`,
  );

  if (Number.isNaN(date.getTime())) {
    return raw;
  }

  const parts = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).formatToParts(date);

  const p = parts.reduce((values, { type, value }) => {
    values[type] = value;
    return values;
  }, {});

  return `${p.day} ${p.month}, ${p.hour}:${p.minute} ${p.dayPeriod.toUpperCase()}`;
}

function toSlug(value) {
  return String(value || "index")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function IndicesTable({
  indices = [],
  initialExchange = "NSE",
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(initialExchange);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState(null);
  const [mobileMetricIndex, setMobileMetricIndex] = useState(0);

  useEffect(() => {
    const search = searchTerm.trim().toLowerCase();

    if (!search) {
      return;
    }

    // Direct exchange search
    if (search === "nse") {
      setActiveTab("NSE");
      return;
    }

    if (search === "bse") {
      setActiveTab("BSE");
      return;
    }

    const matchedIndex = (Array.isArray(indices) ? indices : []).find(
      (item) => {
        if (!item) return false;

        const name = String(item.name || "").toLowerCase();
        const symbol = String(item.symbol || "").toLowerCase();
        const indexCode = String(item.indexCode || "").toLowerCase();

        return (
          name.includes(search) ||
          symbol.includes(search) ||
          indexCode.includes(search)
        );
      },
    );

    if (matchedIndex?.exchange) {
      const exchange = String(matchedIndex.exchange).toUpperCase();

      if (exchange === "NSE" || exchange === "BSE") {
        setActiveTab(exchange);
      }
    }
  }, [searchTerm, indices]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    function restoreExchangeFromUrl() {
      const params = new URLSearchParams(window.location.search);
      setActiveTab(params.get("exchange") === "bse" ? "BSE" : "NSE");
    }

    window.addEventListener("popstate", restoreExchangeFromUrl);
    return () => window.removeEventListener("popstate", restoreExchangeFromUrl);
  }, []);

  function changeExchange(value) {
    setActiveTab(value);

    if (typeof window === "undefined") {
      return;
    }

    const params = new URLSearchParams(window.location.search);

    if (value === "BSE") {
      params.set("exchange", "bse");
    } else {
      params.delete("exchange");
    }

    params.delete("page");
    const query = params.toString();

    router.push(`${window.location.pathname}${query ? `?${query}` : ""}`, {
      scroll: false,
    });
  }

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

  const visibleIndices = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return (Array.isArray(indices) ? indices : []).filter((item) => {
      if (!item) return false;

      const itemExchange = String(item.exchange || "").toUpperCase();

      // const matchesTab = activeTab === "all" || itemExchange === activeTab;
      const matchesTab = itemExchange === activeTab;

      const indexName = String(item.name || item.symbol || "").toLowerCase();

      const exchange = itemExchange.toLowerCase();
      const indexCode = String(item.indexCode || "").toLowerCase();

      const matchesSearch =
        !search ||
        indexName.includes(search) ||
        exchange.includes(search) ||
        indexCode.includes(search);

      return matchesTab && matchesSearch;
    });
  }, [activeTab, searchTerm, indices]);

  const sortedIndices = useMemo(() => {
    if (!sortConfig) {
      return visibleIndices;
    }

    return [...visibleIndices].sort((a, b) => {
      const first = Number(a?.[sortConfig.key]);
      const second = Number(b?.[sortConfig.key]);

      const firstValue = Number.isFinite(first) ? first : -Infinity;

      const secondValue = Number.isFinite(second) ? second : -Infinity;

      if (!Number.isFinite(first) && !Number.isFinite(second)) {
        return 0;
      }

      if (!Number.isFinite(first)) {
        return 1;
      }

      if (!Number.isFinite(second)) {
        return -1;
      }

      return sortConfig.direction === "asc"
        ? firstValue - secondValue
        : secondValue - firstValue;
    });
  }, [visibleIndices, sortConfig]);

  const mobileMetrics = [
    {
      key: "cmp",
      label: "CMP",
      render: (index) => (
        <span className="d-flex flex-column align-items-end">
          <span>{formatNumber(index?.last)}</span>

          <span className="small">
            <span className={getChangeClass(index?.change)}>
              {formatNumber(index?.change) ?? "—"}
            </span>

            <span className={`ms-1 ${getChangeClass(index?.percent)}`}>
              ({formatNumber(index?.percent) ?? "—"}%)
            </span>
          </span>
        </span>
      ),
    },
    // {
    //   key: "change",
    //   label: "Chg.",
    //   render: (index) => (
    //     <span className={getChangeClass(index?.change)}>
    //       {formatSignedNumber(index?.change)}
    //     </span>
    //   ),
    // },
    // {
    //   key: "percent",
    //   label: "Chg(%)",
    //   render: (index) => (
    //     <span className={getChangeClass(index?.percent)}>
    //       {formatPercent(index?.percent)}
    //     </span>
    //   ),
    // },
    {
      key: "high",
      label: "High",
      render: (index) => formatNumber(index?.high),
    },
    {
      key: "low",
      label: "Low",
      render: (index) => formatNumber(index?.low),
    },
    {
      key: "open",
      label: "Open",
      render: (index) => formatNumber(index?.open),
    },
    {
      key: "previousClose",
      label: "Prev. Close",
      render: (index) => formatNumber(index?.previousClose),
    },
  ];

  const mobileMetric = mobileMetrics[mobileMetricIndex];

  const columns = [
    {
      key: "index",
      cellTag: "th",
      title: "Index",
      headerClassName: "text-start text-nowrap py-2 px-3 align-bottom",
      cellClassName: "py-3 px-3 text-start text-nowrap",
    },
    {
      key: "mobileMetric",
      title: (
        <button
          className="bg-transparent border-0 p-0 text-body-emphasis fw-bold"
          type="button"
          aria-label={`Showing ${mobileMetric.label}. Click to show the next column.`}
          onClick={() =>
            setMobileMetricIndex((index) => (index + 1) % mobileMetrics.length)
          }
        >
          <span className="me-1" aria-hidden="true">
            ‹›
          </span>

          {mobileMetric.label}
        </button>
      ),
      headerClassName:
        "d-md-none text-end text-nowrap py-2 px-3 text-body-emphasis fw-semibold",
      cellClassName: "d-md-none py-2 px-3 text-end text-nowrap",
      render: mobileMetric.render,
    },
    {
      key: "last",
      title: "CMP",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (index) => formatNumber(index?.last),
    },
    {
      key: "change",
      title: (
        <button
          className="bg-transparent border-0 p-0 d-inline-flex align-items-center gap-1"
          type="button"
          onClick={() => toggleSort("change")}
          aria-label={`Sort Chg. ${getSortDirection("change")}`}
        >
          <span className="text-body-emphasis fw-semibold" aria-hidden="true">
            {getSortIcon("change")}
          </span>

          <span>Chg.</span>
        </button>
      ),
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (index) => (
        <span
          className={`d-inline-flex align-items-center gap-1 fw-normal ${getChangeClass(
            index?.change,
          )}`}
        >
          {/* {Number(index?.change) > 0 ? (
            <span aria-hidden="true">▲</span>
          ) : Number(index?.change) < 0 ? (
            <span aria-hidden="true">▼</span>
          ) : null} */}

          {formatNumber(index?.change)}
        </span>
      ),
    },
    {
      key: "percent",
      title: (
        <button
          className="bg-transparent border-0 p-0 d-inline-flex align-items-center gap-1"
          type="button"
          onClick={() => toggleSort("percent")}
          aria-label={`Sort Chg(%) ${getSortDirection("percent")}`}
        >
          <span className="text-body-emphasis fw-semibold" aria-hidden="true">
            {getSortIcon("percent")}
          </span>

          <span>Chg(%)</span>
        </button>
      ),
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (index) => (
        <span className={`${getChangeClass(index?.percent)}`}>
          {formatNumber(index?.percent ?? "—")}%
        </span>
      ),
    },
    {
      key: "high",
      title: "High",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (index) => formatNumber(index?.high),
    },
    {
      key: "low",
      title: "Low",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (index) => formatNumber(index?.low),
    },
    {
      key: "open",
      title: "Open",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 px-2",
      cellClassName: "d-none d-md-table-cell py-2 px-2 text-end text-nowrap",
      render: (index) => formatNumber(index?.open),
    },
    {
      key: "previousClose",
      title: "Prev. Close",
      headerClassName: "d-none d-md-table-cell text-end text-nowrap py-2 ps-2 pe-3",
      cellClassName: "d-none d-md-table-cell py-2 ps-2 pe-3 text-end text-nowrap",
      render: (index) => formatNumber(index?.previousClose),
    },
  ];

  const tableData = useMemo(() => {
    return sortedIndices.map((index, rowIndex) => {
      const indexName = index?.name || index?.symbol || "index";

      return {
        id:
          index?.id ?? `${indexName}-${index?.exchange || "index"}-${rowIndex}`,

        index: (
          <span className="d-flex flex-column text-nowrap">
            <Link
              className="text-body text-decoration-none fw-bold text-truncate primary-hover title-link"
              style={{ maxWidth: "200px" }}
              href={`/indices/${toSlug(indexName)}`}
            >
              {indexName}
            </Link>

            <span className="small fw-normal text-muted">
              {formatUpdatedAt(index?.updatedAt)}
            </span>
          </span>
        ),

        last: index?.last,
        change: index?.change,
        percent: index?.percent,
        high: index?.high,
        low: index?.low,
        open: index?.open,
        previousClose: index?.previousClose,
      };
    });
  }, [sortedIndices]);

  return (
    <>
      {/* Tabs + Search */}
      <div className="row align-items-center justify-content-between g-3 mb-3">
        {/* Tabs */}
        <div className="col-12 col-xl-3">
          <nav
            className="nav d-inline-flex flex-nowrap gap-4 flex-grow-1 overflow-x-auto overflow-y-hidden mb-0 border-bottom rounded-top hide-scrollbar"
            role="tablist"
            aria-label="Index exchange"
          >
            {tabs.map(([value, label]) => (
              <button
                key={value}
                className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 px-0 py-2 bg-transparent fs-6 ${
                  activeTab === value
                    ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
                    : "text-body-emphasis fw-normal"
                }`}
                type="button"
                role="tab"
                aria-selected={activeTab === value}
                onClick={() => changeExchange(value)}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Search */}
        <div className="col-12 col-xl-4">
          <div className="input-group">
            <span className="input-group-text">
              <span aria-hidden="true">
                <i className="fa-solid fa-magnifying-glass" />
              </span>
            </span>

            <input
              type="search"
              className="form-control"
              placeholder="Search indices..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Search indices"
            />
          </div>
        </div>
      </div>

      {/* Common Table */}
      <div aria-label="Market-indices">
        <CommonTable
          columns={columns}
          data={tableData}
          caption="Live NSE and BSE index prices"
          renderBeforeRow={(index, count) =>
            count >= 8 && index === Math.floor(count / 2)
              ? <HomeAdBanner format="leaderboard" />
              : null
          }
          emptyTitle={searchTerm ? "No Indices Found" : "No Indices Available"}
          emptyMessage={
            searchTerm
              ? `No indices found for "${searchTerm}".`
              : "No indices are available right now."
          }
          pagination
          paginationResetKey={`${activeTab}-${searchTerm}`}
          pageSize={25}
          pageSizeOptions={[25, 50, 100]}
          tableClassName="small screener-stock-table"
          containerClassName="border-0"
          itemLabel="indices"
          scrollable={false}
        />
      </div>

      {/* Search result summary */}
      {searchTerm ? (
        <div className="d-flex justify-content-end mt-2">
          <button
            type="button"
            className="btn btn-link btn-sm p-0 text-decoration-none"
            onClick={() => setSearchTerm("")}
          >
            Clear search
          </button>
        </div>
      ) : null}
    </>
  );
}
