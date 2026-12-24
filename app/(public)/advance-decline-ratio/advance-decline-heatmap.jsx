"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { CommonAside } from "../../../components/common/common-aside";
import { TabNav } from "../../../components/tab-nav";

const number = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function format(value, digits = 2) {
  const parsed = number(value);
  return parsed === null
    ? "—"
    : new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(parsed);
}

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function queryHref(exchange, indexName) {
  const params = new URLSearchParams({ exchange });
  if (indexName) params.set("index", slugify(indexName));
  return `/advance-decline-ratio?${params.toString()}`;
}

function breadthFor(rows, index) {
  const target = normalize(index?.name);
  const matches = rows.flatMap((item) => {
    const candidates = [item?.IndexName, item?.IndexLongName, item?.GROUP, item?.symbol]
      .map(normalize)
      .filter(Boolean);
    const candidate = candidates.find((name) => name === target) ||
      candidates
        .filter((name) => name.length >= 4 && (name.endsWith(target) || target.endsWith(name)))
        .sort((a, b) => b.length - a.length)[0];
    return candidate ? [{ item, candidate }] : [];
  });
  const row = matches.sort((a, b) => {
    const aExact = a.candidate === target ? 1 : 0;
    const bExact = b.candidate === target ? 1 : 0;
    return bExact - aExact || b.candidate.length - a.candidate.length;
  })[0]?.item;
  return {
    advances: number(row?.ADV ?? row?.advances) ?? 0,
    declines: number(row?.DEC ?? row?.declines) ?? 0,
    unchanged: number(row?.NOC ?? row?.unchanged) ?? 0,
  };
}

const INDEX_ORDER = {
  NSE: [
    ["nifty50"],
    ["niftybank", "banknifty"],
    ["niftymidcap100"],
    ["niftynext50"],
    ["nifty100"],
    ["nifty200"],
    ["nifty500"],
    ["niftysmallcap100"],
    ["niftymidcap50"],
    ["niftysmallcap50", "niftysmcap50"],
  ],
  BSE: [
    ["sensex"],
    ["bse100"],
    ["bse200"],
    ["bse500"],
    ["bsemidcap", "bsemidcapselect"],
    ["bsesmallcap", "bsesmallcapselect"],
    ["bankex", "bsebankex"],
  ],
};

function breadthBar(advances, declines) {
  const total = advances + declines;
  const advanceWidth = total > 0 ? (advances / total) * 100 : 50;
  return (
    <div
      className="progress"
      role="img"
      aria-label={`${advances} advancing, ${declines} declining`}
      style={{ height: "5px" }}
    >
      <div
        className="progress-bar bg-success"
        style={{ width: `${advanceWidth}%` }}
      />
      <div
        className="progress-bar bg-danger"
        style={{ width: `${100 - advanceWidth}%` }}
      />
    </div>
  );
}

export default function AdvanceDeclineHeatmap({
  exchange,
  indices,
  breadth,
  activeIndex,
  stocks,
}) {
  const [mode, setMode] = useState("stocks");
  const [weighting, setWeighting] = useState("equal");
  const [category, setCategory] = useState("key");
  const [indexSearch, setIndexSearch] = useState("");
  const [expandedIndex, setExpandedIndex] = useState(activeIndex?.name || null);
  const benchmark = activeIndex || indices[0];

  useEffect(() => {
    setExpandedIndex(activeIndex?.name || null);
  }, [activeIndex?.name]);
  const visibleIndices = useMemo(() => {
    const ordered =
      category === "key"
        ? (INDEX_ORDER[exchange] || []).map((aliases) =>
            indices.find((index) =>
              aliases.some((alias) => normalize(index.name).endsWith(alias)),
            ),
          )
        : indices.filter((index) =>
            /commodit|industr|consumer|consdiscret|energy|^niftyit$|^bseit$|telecom|utilit|auto|durable|capital|fmcg|metal|oilgas|realty|financial|finserv|power|health|teck|psu|privatebank|media|pharma/.test(
              normalize(index.name),
            ),
          );
    return ordered.filter((index) => {
      if (!index) return false;
      const counts = breadthFor(breadth, index);
      if (counts.advances + counts.declines + counts.unchanged === 0) {
        return false;
      }
      return !indexSearch || index.name.toLowerCase().includes(indexSearch.trim().toLowerCase());
    });
  }, [indices, breadth, exchange, category, indexSearch]);

  const sortedStocks = useMemo(() => {
    const rows = [...stocks];
    rows.sort((a, b) => {
      if (weighting === "major")
        return (
          Math.abs(number(b.percent) ?? 0) - Math.abs(number(a.percent) ?? 0)
        );
      if (weighting === "cap")
        return (number(b.marketCap) ?? 0) - (number(a.marketCap) ?? 0);
      return (number(b.percent) ?? 0) - (number(a.percent) ?? 0);
    });
    return rows;
  }, [stocks, weighting]);

  return (
    <div className="text-body">
      <header className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom px-2">
        <TabNav
          items={["NSE", "BSE"].map((name) => ({
            key: name,
            label: name,
            href: queryHref(
              name,
              name === exchange
                ? activeIndex?.name
                : name === "BSE"
                  ? "BSE SENSEX"
                  : "NIFTY 50",
            ),
          }))}
          activeKey={exchange}
          ariaLabel="Exchange"
          className="hide-scrollbar"
          variant="underline"
        />
        <div className="d-none d-md-flex flex-wrap align-items-center gap-2 small">
          <strong>{benchmark?.name || `${exchange} Market`}</strong>
          <strong>{format(benchmark?.last)}</strong>
          <span
            className={
              (number(benchmark?.change) ?? 0) < 0
                ? "text-danger"
                : "text-success"
            }
          >
            {format(benchmark?.change)} ({format(benchmark?.percent)}%)
          </span>
        </div>
      </header>

      <section className="border border-top-0">
        <div className="row g-0">
          <CommonAside
            className="col-12 col-md-4 col-xl-3 border-end"
            contentClassName=""
            ariaLabel="Index filters"
          >
          <div className="d-flex justify-content-between align-items-center p-2 border-bottom">
            <strong className="small">FILTERS</strong>
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
              onClick={() => {
                setCategory("key");
                setIndexSearch("");
              }}
            >
              CLEAR ALL
            </button>
          </div>
          <div className="d-grid gap-2 p-2">
            <label className="visually-hidden" htmlFor="ad-category">
              Index group
            </label>
            <select
              id="ad-category"
              className="form-select form-select-sm"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Index group"
            >
              <option value="key">Key Indices</option>
              <option value="sectoral">Sectoral Indices</option>
            </select>
            <label className="visually-hidden" htmlFor="ad-index-search">
              Search indices
            </label>
            <input
              id="ad-index-search"
              type="search"
              className="form-control form-control-sm"
              placeholder="Search indices"
              value={indexSearch}
              onChange={(event) => setIndexSearch(event.target.value)}
            />
            </div>

            <div
              className="list-group list-group-flush"
              style={
                visibleIndices.length > 10
                  ? { maxHeight: "480px", overflowY: "auto" }
                  : undefined
              }
            >
              {visibleIndices.map((index) => {
                const counts = breadthFor(breadth, index);
                const selected = benchmark?.name === index.name;
                const expanded = expandedIndex === index.name;
                const panelId = `ad-panel-${slugify(index.name)}`;
                return (
                  <div
                    key={index.id || index.name}
                    className="list-group-item p-0"
                    style={{
                      borderLeft: selected
                        ? "3px solid var(--bs-primary)"
                        : "3px solid transparent",
                    }}
                  >
                    <Link
                      href={queryHref(exchange, index.name)}
                      className={`d-block px-2 py-2 text-decoration-none ${selected ? "text-body fw-semibold" : "text-body-secondary"}`}
                      aria-expanded={expanded}
                      aria-controls={panelId}
                      onClick={(event) => {
                        if (selected) {
                          event.preventDefault();
                          setExpandedIndex(expanded ? null : index.name);
                        } else {
                          setExpandedIndex(index.name);
                        }
                      }}
                    >
                      <div className="d-none d-md-flex align-items-center justify-content-between gap-3 small">
                        <span className="text-truncate">{index.name}</span>
                        <div className="flex-shrink-0" style={{ width: "55%" }}>
                          {breadthBar(counts.advances, counts.declines)}
                          <div className="d-flex justify-content-between small" style={{ fontSize: "10px" }}>
                            <span className="text-success">{counts.advances}</span>
                            <span className="text-danger">{counts.declines}</span>
                          </div>
                        </div>
                      </div>
                      <div className="d-flex d-md-none flex-column gap-1 small">
                        <div className="d-flex align-items-center justify-content-between gap-2">
                          <strong className="text-truncate">{index.name}</strong>
                          <span className="d-flex align-items-center gap-1 text-nowrap">
                            <span>{format(index.last)}</span>
                            <span className={(number(index.change) ?? 0) < 0 ? "text-danger" : "text-success"}>
                              {(number(index.change) ?? 0) < 0 ? "▼" : "▲"} {format(index.change)} ({format(index.percent)}%)
                            </span>
                            <i className={`fa-solid ${expanded ? "fa-chevron-up" : "fa-chevron-down"}`} aria-hidden="true" />
                          </span>
                        </div>
                        <div className="d-flex align-items-center gap-1">
                          <span className="text-success">{counts.advances}</span>
                          <div className="flex-grow-1">{breadthBar(counts.advances, counts.declines)}</div>
                          <span className="text-danger">{counts.declines}</span>
                        </div>
                      </div>
                    </Link>
                    {selected && expanded && (
                      <div
                        id={panelId}
                        className="d-md-none border-top"
                        role="region"
                        aria-label={`${index.name} details`}
                      >
                        <AdvanceDeclinePanel
                          mode={mode}
                          setMode={setMode}
                          weighting={weighting}
                          setWeighting={setWeighting}
                          activeIndex={activeIndex}
                          sortedStocks={sortedStocks}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CommonAside>

          <div className="d-none d-md-block col-md-8 col-xl-9">
            <AdvanceDeclinePanel
              mode={mode}
              setMode={setMode}
              weighting={weighting}
              setWeighting={setWeighting}
              activeIndex={activeIndex}
              sortedStocks={sortedStocks}
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function AdvanceDeclinePanel({
  mode,
  setMode,
  weighting,
  setWeighting,
  activeIndex,
  sortedStocks,
}) {
  const weightingGroup = useId();

  function stockTileTone(change) {
    if (change >= 2) return "bg-success text-white";
    if (change > 0) return "bg-success bg-opacity-10 text-success-emphasis";
    if (change <= -2) return "bg-danger text-white";
    if (change < 0) return "bg-danger bg-opacity-10 text-danger-emphasis";
    return "text-body";
  }

  const sectors = Object.entries(
    sortedStocks.reduce((groups, stock) => {
      const sector = stock.sector || "Other";
      (groups[sector] ||= []).push(stock);
      return groups;
    }, {}),
  ).map(([sector, members]) => {
    const values = members
      .map((stock) => number(stock.percent))
      .filter((value) => value !== null);
    return {
      sector,
      members,
      average: values.length
        ? values.reduce((sum, value) => sum + value, 0) / values.length
        : 0,
    };
  });

  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-2 border-bottom p-2">
        <div className="btn-group btn-group-sm" role="group" aria-label="Heatmap view">
          <button
            type="button"
            className={`btn ${mode === "stocks" ? "btn-primary" : "btn-outline-secondary"}`}
            onClick={() => setMode("stocks")}
          >
            Stocks
          </button>
          <button
            type="button"
            className={`btn ${mode === "sectors" ? "btn-primary" : "btn-outline-secondary"}`}
            onClick={() => setMode("sectors")}
          >
            Sectors
          </button>
        </div>
        <fieldset className="d-flex flex-wrap align-items-center gap-2 border-0 m-0 p-0 small">
          <legend className="visually-hidden">Heatmap weighting</legend>
          {[
            ["equal", "Equal Weighted"],
            ["major", "Major To Minor Moves"],
            ["cap", "Market Cap Weighted"],
          ].map(([value, label]) => (
            <label className="form-check form-check-inline m-0" key={value}>
              <input
                className="form-check-input"
                type="radio"
                name={weightingGroup}
                checked={weighting === value}
                onChange={() => setWeighting(value)}
              />
              <span className="form-check-label">{label}</span>
            </label>
          ))}
        </fieldset>
      </div>

      {mode === "stocks" && (
        <div
          className="d-flex flex-wrap align-items-center gap-3 border-bottom px-2 py-2 small"
          aria-label="Heatmap color legend for daily price changes"
        >
          <span className="text-secondary">1D change:</span>
          {[
            ["bg-success", "Gain 2% or more"],
            ["bg-success bg-opacity-25 border", "Gain below 2%"],
            ["bg-danger bg-opacity-25 border", "Loss below 2%"],
            ["bg-danger", "Loss 2% or more"],
            ["border", "Unchanged"],
          ].map(([color, label]) => (
            <span className="d-inline-flex align-items-center gap-1" key={label}>
              <span
                className={color}
                aria-hidden="true"
                style={{ width: "10px", height: "10px" }}
              />
              {label}
            </span>
          ))}
        </div>
      )}

      {mode === "stocks" ? (
        sortedStocks.length ? (
          <div
            className="d-grid gap-1 p-2"
            aria-label={`${activeIndex?.name || "Index"} stock heatmap`}
            style={{ gridTemplateColumns: "repeat(auto-fill, minmax(105px, 1fr))" }}
          >
            {sortedStocks.map((stock, index) => {
              const change = number(stock.percent) ?? 0;
              const stockKey = stock.id || stock.coCode || stock.name || "stock";
              return (
                <div key={`${stockKey}-${index}`}>
                  <Link
                    className={`d-flex h-100 flex-column align-items-center justify-content-center gap-0 p-1 text-center text-decoration-none ${stockTileTone(change)}`}
                    href={
                      stock.symbol
                        ? `/share-price/${slugify(stock.symbol)}`
                        : "#"
                    }
                    title={`${stock.name}: ${format(stock.percent)}%`}
                  >
                    <strong className="small text-truncate w-100">
                      {stock.symbol || stock.name}
                    </strong>
                    <span className="small">{format(stock.price)}</span>
                    <span className="small fw-semibold">
                      {format(stock.percent)}%
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center text-secondary py-5">
            Constituent stock data is temporarily unavailable.
          </div>
        )
      ) : (
        <div
          className="d-grid gap-1 p-2"
          style={{ gridTemplateColumns: "repeat(auto-fill, minmax(135px, 1fr))" }}
        >
          {sectors.map(({ sector, members, average }) => (
            <div key={sector}>
              <div
                className={`d-flex h-100 flex-column align-items-center justify-content-center gap-1 border p-2 text-center ${stockTileTone(average)}`}
              >
                <strong>{sector}</strong>
                <span className="small">{members.length} stocks</span>
                <span className="fw-semibold">{format(average)}%</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="border-top p-2 small text-secondary">
        Showing {sortedStocks.length} constituents | 1D change
      </div>
    </>
  );
}
