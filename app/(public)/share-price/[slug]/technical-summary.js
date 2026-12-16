// Shared by the share-price page (server) and the technicals client component.

export function asDisplayText(value) {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  if (typeof value !== "object") {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value.map(asDisplayText).filter(Boolean).join(", ");
  }

  return (
    value.companyName ||
    value.CompLname ||
    value.LNAME ||
    value.lname ||
    value.Symbol ||
    value.symbol ||
    value.Sc_code ||
    value.sc_code ||
    value.ISIN ||
    value.isin ||
    ""
  );
}
export function buildTechnicalIndicatorSummary(data) {
  if (!data || typeof data !== "object") {
    return null;
  }

  const momentumRows = normalizeOscillatorRows(data.momentumOscillators);
  const trendRows = normalizeOscillatorRows(data.trendOscillators);
  const movingAverageRows = normalizeMovingAverageRows(data.movingAverages);
  const returnRows = normalizeDurationRows(data.durations);

  if (
    !momentumRows.length &&
    !trendRows.length &&
    !movingAverageRows.length &&
    !returnRows.length
  ) {
    return null;
  }

  return {
    momentum: {
      counts: {
        bullish: Number(data.momentumOscillatorBuyCount) || 0,
        bearish: Number(data.momentumOscillatorSellCount) || 0,
        neutral: Number(data.momentumOscillatorNeutralCount) || 0,
      },
      rows: momentumRows,
    },
    trend: {
      counts: {
        bullish: Number(data.trendOscillatorBuyCount) || 0,
        bearish: Number(data.trendOscillatorSellCount) || 0,
        neutral: Number(data.trendOscillatorNeutralCount) || 0,
      },
      rows: trendRows,
    },
    movingAverages: {
      counts: {
        bullish: Number(data.movingAverageBuyCount) || 0,
        bearish: Number(data.movingAverageSellCount) || 0,
        neutral: 0,
      },
      rows: movingAverageRows,
    },
    returns: returnRows,
  };
}
function normalizeOscillatorRows(rows) {
  return (Array.isArray(rows) ? rows : []).map((row) => ({
    label: asDisplayText(row.period || row.indicator || row.name),
    value: Number(row.value),
    action: formatTechnicalAction(row.action),
  }));
}
function normalizeMovingAverageRows(rows) {
  return (Array.isArray(rows) ? rows : []).map((row) => ({
    period: formatMovingAveragePeriod(row.period),
    sma: normalizeMovingAverageValue(row.simple),
    ema: normalizeMovingAverageValue(row.exponential),
  }));
}
function normalizeMovingAverageValue(item) {
  return {
    value: Number(item?.value),
    className: getActionClass(formatTechnicalAction(item?.action)),
  };
}
function normalizeDurationRows(rows) {
  return (Array.isArray(rows) ? rows : []).map((row) => ({
    label: formatDurationLabel(row.duration),
    value: Number(row.value),
  }));
}
function formatTechnicalAction(action) {
  const normalized = String(action || "")
    .trim()
    .toLowerCase();

  if (normalized === "buy" || normalized === "bullish") {
    return "Bullish";
  }

  if (normalized === "sell" || normalized === "bearish") {
    return "Bearish";
  }

  if (normalized === "oversold") {
    return "Oversold";
  }

  if (normalized === "overbought") {
    return "Overbought";
  }

  return "Neutral";
}
function formatMovingAveragePeriod(value) {
  return String(value || "")
    .replace(/^MA\s*/i, "MA ")
    .trim();
}
function formatDurationLabel(value) {
  return String(value || "")
    .replace(/\s*Returns\s*\(%\)\s*$/i, "")
    .trim();
}
export function formatIndicatorValue(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "--";
  }

  return number.toFixed(2).replace(/\.?0+$/, "");
}
export function getActionClass(action) {
  if (action === "Bullish") {
    return "text-success";
  }

  if (action === "Bearish") {
    return "text-danger";
  }

  return "text-secondary";
}