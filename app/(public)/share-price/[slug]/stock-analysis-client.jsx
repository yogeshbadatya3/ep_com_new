"use client";

import { useEffect, useState } from "react";

import { CommonTable } from "../../../../components/CommonTable";
import { SectionLoadingCard } from "./section-loading-card";
import StockZoneChart from "./stock-zone-chart";
import { getStockAnalysisAction } from "./stock-events-actions";
import {
  buildTechnicalIndicatorSummary,
  formatIndicatorValue,
  getActionClass,
} from "./technical-summary";

// The price-zone chart and the technical indicators come from the two slowest
// calls on the page (market prediction ~1s, technical scan ~1.4s), so they load
// after the page instead of holding back the server-rendered HTML. The pivot
// table comes from the quote and stays server-rendered (passed in as pivot).
export default function StockAnalysisClient({
  coCode,
  companyName,
  pivot,
  symbol,
}) {
  const [state, setState] = useState({
    summary: null,
    zoneRows: [],
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;
    setState({ summary: null, zoneRows: [], loading: true });

    getStockAnalysisAction({ coCode })
      .then((data) => {
        if (!cancelled) {
          setState({
            summary: buildTechnicalIndicatorSummary(data?.technicalScan),
            zoneRows: Array.isArray(data?.zoneRows) ? data.zoneRows : [],
            loading: false,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ summary: null, zoneRows: [], loading: false });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [coCode]);

  const { summary, zoneRows, loading } = state;

  return (
    <>
      <section className="mt-3 mt-lg-4">
        <div className="row gy-3 gx-3">
          <div className="col-lg-12">
            {loading ? (
              <SectionLoadingCard
                title={`${companyName} Bullish / Bearish Zone`}
              />
            ) : (
              <StockZoneChart companyName={companyName} rows={zoneRows} />
            )}
          </div>
        </div>
      </section>
      <TechnicalsSection
        loading={loading}
        pivot={pivot}
        summary={summary}
        symbol={symbol}
      />
    </>
  );
}

function TechnicalsSection({ loading, pivot, summary, symbol }) {
  if (!pivot && !summary && !loading) {
    return null;
  }

  const movingAverageRows = summary?.movingAverages.rows.map((row) => ({
    ...row,
    emaClass: `px-3 py-2 text-end ${row.ema.className}`,
    emaDisplay: formatIndicatorValue(row.ema.value),
    smaClass: `px-3 py-2 text-end ${row.sma.className}`,
    smaDisplay: formatIndicatorValue(row.sma.value),
  }));
  const loadingCard = (title) =>
    loading ? <SectionLoadingCard headingTag="h3" title={title} /> : null;

  return (
    <section id="technicals" className="mt-3 mt-lg-4">
      <h2 className="fs-4 fw-bold mb-3 text-body-emphasis">
        {symbol || "Stock"} Technicals
      </h2>
      <div className="row gy-3 gx-3">
        <div className="col-12 col-lg-6">
          <div className="d-grid gap-3">
            {pivot}

            {summary ? (
              <article className="border rounded-3 bg-body h-100 overflow-hidden">
                <div className="px-3 pt-3 pb-2">
                  <h3 className="fs-6 fw-bold mb-0 text-body-emphasis">
                    Trend Oscillator
                  </h3>
                  <TechnicalCounts counts={summary.trend.counts} />
                </div>
                <TechnicalSignalTable
                  columns={["Indicator", "Value", "Action"]}
                  rows={summary.trend.rows}
                />
              </article>
            ) : (
              loadingCard("Trend Oscillator")
            )}
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <div className="d-grid gap-3">
            {summary ? (
              <article className="border rounded-3 bg-body h-100 overflow-hidden">
                <div className="px-3 pt-3 pb-2">
                  <h3 className="fs-6 fw-bold mb-0 text-body-emphasis">
                    Moving Averages
                  </h3>
                  <TechnicalCounts counts={summary.movingAverages.counts} />
                </div>
                <CommonTable
                  columns={[
                    {
                      key: "period",
                      title: "Period",
                      cellClassName: "px-3 py-2",
                    },
                    {
                      key: "smaDisplay",
                      title: "SMA",
                      headerClassName: "px-3 py-3 text-end",
                      cellClassNameKey: "smaClass",
                    },
                    {
                      key: "emaDisplay",
                      title: "EMA",
                      headerClassName: "px-3 py-3 text-end",
                      cellClassNameKey: "emaClass",
                    },
                  ]}
                  data={movingAverageRows}
                  compactMobile={false}
                  containerClassName="border-0 rounded-0"
                  tableClassName="small table-striped table-borderless"
                />
              </article>
            ) : (
              loadingCard("Moving Averages")
            )}

            {summary ? (
              <article className="border rounded-3 bg-body h-100 overflow-hidden">
                <div className="px-3 pt-3 pb-2">
                  <h3 className="fs-6 fw-bold mb-0 text-body-emphasis">
                    Momentum Oscillator
                  </h3>
                  <TechnicalCounts counts={summary.momentum.counts} />
                </div>
                <TechnicalSignalTable
                  columns={["Indicator", "Value", "Action"]}
                  rows={summary.momentum.rows}
                />
              </article>
            ) : (
              loadingCard("Momentum Oscillator")
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function TechnicalCounts({ counts }) {
  return (
  <div className="d-flex align-items-center gap-1">
  <p className="text-success mb-0 small">
    (Bullish: {counts.bullish})
  </p>
  <p className="text-danger mb-0 small">
    (Bearish: {counts.bearish})
  </p>
  <p className="text-secondary mb-0 small">
    (Neutral: {counts.neutral})
  </p>
</div>
  );
}
function TechnicalSignalTable({ columns, rows }) {
  const tableRows = rows.map((row) => ({
    ...row,
    actionClass: `px-3 py-2 text-end ${getActionClass(row.action)}`,
    valueDisplay: formatIndicatorValue(row.value),
  }));

  return (
    <CommonTable
      columns={[
        { key: "label", title: columns[0], cellClassName: "px-3 py-2" },
        {
          key: "valueDisplay",
          title: columns[1],
          headerClassName: "px-3 py-3 text-end",
          cellClassName: "px-3 py-2 text-end",
        },
        {
          key: "action",
          title: columns[2],
          headerClassName: "px-3 py-3 text-end",
          cellClassNameKey: "actionClass",
        },
      ]}
      data={tableRows}
      compactMobile={false}
      containerClassName="border-0 rounded-0"
      tableClassName="small table-striped table-borderless"
    />
  );
}
