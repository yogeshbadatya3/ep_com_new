export const defaultSeoKeywords = [
  "EquityPandit",
  "stock market",
  "NSE",
  "BSE",
  "Nifty",
  "Sensex"
];

export function getSeoKeywords(keywords, fallbackKeywords = []) {
  const values = [
    ...toKeywordList(keywords),
    ...toKeywordList(fallbackKeywords),
    ...defaultSeoKeywords
  ];

  return [...new Set(values.map(cleanKeyword).filter(Boolean))];
}

function toKeywordList(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === "string") {
    return value.split(",");
  }

  return [];
}

function cleanKeyword(value) {
  return String(value || "").trim();
}
