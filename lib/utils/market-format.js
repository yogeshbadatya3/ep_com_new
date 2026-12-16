export function formatNumber(value, options = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "--";
  }

  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
    ...options,
  }).format(Number(value));
}

export function formatSignedNumber(value, options = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "--";
  }

  const numericValue = Number(value);
  const prefix = numericValue > 0 ? "+" : "";
  return `${prefix}${formatNumber(numericValue, options)}`;
}

export function formatPercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "--";
  }

  return `${formatSignedNumber(value, { maximumFractionDigits: 2 })}%`;
}

export function formatCompactNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "--";
  }

  const numericValue = Number(value);
  const absoluteValue = Math.abs(numericValue);

  if (absoluteValue >= 10000000) {
    return `${formatNumber(numericValue / 10000000, { maximumFractionDigits: 2 })} Cr`;
  }

  if (absoluteValue >= 100000) {
    return `${formatNumber(numericValue / 100000, { maximumFractionDigits: 2 })} L`;
  }

  return formatNumber(numericValue, { maximumFractionDigits: 0 });
}

export function formatMarketDate(value) {
  if (!value) {
    return "--";
  }

  const date = new Date(value);

  if (Number.isNaN(date.valueOf())) {
    return "--";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function trendClass(value) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue === 0) {
    return "text-secondary";
  }

  return numericValue > 0 ? "text-success" : "text-danger";
}
