export function hasUsableQuote(quote) {
  return [
    "Price",
    "price",
    "open_Price",
    "Open_Price",
    "High_Price",
    "Low_Price",
    "Volume",
    "volume",
  ].some((key) => {
    const value = Number(quote?.[key]);
    return Number.isFinite(value) && value > 0;
  });
}
