"use client";

// Intraday feeds include the 09:00–09:15 pre-open auction, whose prices jump
// around and show up as a spike at the start of the line.
function isPreOpen(point) {
  const time = String(point?.date ?? "").match(/T(\d{2}):(\d{2})/);

  return time ? Number(time[1]) * 60 + Number(time[2]) < 9 * 60 + 15 : false;
}

export function MiniReturnChart({ points = [], change, last, label }) {
  const marketPoints = points.filter((point) => !isPreOpen(point));

  let validPoints = (marketPoints.length >= 2 ? marketPoints : points)
    .map((point) => {
      const price = Number(point?.price ?? point?.value ?? point);

      if (!Number.isFinite(price)) return null;

      return { price };
    })
    .filter(Boolean);

  // If only the latest price is available, estimate the starting price
  // using the quoted change.
  if (
    validPoints.length === 1 &&
    Number.isFinite(Number(last)) &&
    Number.isFinite(Number(change))
  ) {
    const latestPrice = Number(last);
    const priceChange = Number(change);

    validPoints = [
      { price: latestPrice - priceChange },
      { price: latestPrice },
    ];
  }

  if (validPoints.length < 2) {
    return <div style={{ height: 24 }} aria-hidden="true" />;
  }

  const width = 120;
  const height = 24;
  const padding = 1.5;

  const prices = validPoints.map((point) => point.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;

  const color = Number(change) < 0 ? "#ff6b6b" : "#3ddc84";

  // X positions depend only on the order of prices.
  const line = validPoints
    .map((point, index) => {
      const x =
        padding + (index / (validPoints.length - 1)) * (width - padding * 2);

      const y =
        padding + (1 - (point.price - min) / range) * (height - padding * 2);

      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      role="img"
      aria-label={label || "Price chart"}
      preserveAspectRatio="none"
    >
      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
