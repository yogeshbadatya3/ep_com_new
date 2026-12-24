import { CommonTable } from "../../../../components/CommonTable";

export default function MutualFundHoldingsSection({ rows, symbol }) {
  const holdings = normalizeMutualFundHoldings(rows);
  const tableRows = holdings.map((row) => ({
    ...row,
    holdingPercentDisplay: formatHoldingPercent(row.holdingPercent),
    marketValueDisplay: formatHoldingNumber(row.marketValue),
    totalSharesDisplay: formatHoldingNumber(row.totalShares),
  }));

  if (!holdings.length) {
    return null;
  }

  return (
    <section className="mt-3 mt-lg-4" id="mf-holdings">
      <article className="border rounded-3 bg-body overflow-hidden">
        <div className="px-3 pt-3 pb-2">
          <h2 className="h6 fw-bold mb-0 text-body-emphasis">
            {symbol || "Stock"} - Mutual Fund Holdings
          </h2>
        </div>
        <CommonTable
          columns={[
            {
              key: "schemeName",
              title: "Scheme Name",
              headerClassName: "px-3 py-3 text-nowrap",
              cellClassName: "px-3 py-2 text-nowrap",
            },
            {
              key: "holdingDate",
              title: "Holding Date",
              headerClassName: "px-3 py-3 text-end text-nowrap",
              cellClassName: "px-3 py-2 text-end text-nowrap",
            },
            {
              key: "marketValueDisplay",
              title: "Market Value (Rs Cr)",
              headerClassName: "px-3 py-3 text-end text-nowrap",
              cellClassName: "px-3 py-2 text-end text-nowrap",
            },
            {
              key: "holdingPercentDisplay",
              title: "Holding (%)",
              headerClassName: "px-3 py-3 text-end text-nowrap",
              cellClassName: "px-3 py-2 text-end text-nowrap",
            },
            {
              key: "totalSharesDisplay",
              title: "Total Shares",
              headerClassName: "px-3 py-3 text-end text-nowrap",
              cellClassName: "px-3 py-2 text-end text-nowrap",
            },
          ]}
          data={tableRows}
          compactMobile={false}
          containerClassName="border-0 rounded-0"
          tableClassName="small table-striped table-borderless"
        />
      </article>
    </section>
  );
}

function normalizeMutualFundHoldings(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => ({
      schemeName: String(row.SchemeName || "").trim(),
      holdingDate: formatHoldingDate(row.PFDate),
      marketValue: Number(row.MktValue),
      holdingPercent: Number(row.Perc_Hold),
      totalShares: Number(row.TotalShares),
    }))
    .filter((row) => row.schemeName);
}

function formatHoldingDate(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "--";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatHoldingNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return number.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatHoldingPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return `${number.toFixed(2)} %`;
}
