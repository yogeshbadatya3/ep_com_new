function calculateChange(price, previousClose) {
  const current = Number(price);
  const previous = Number(previousClose);
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return null;
  }
  return ((current - previous) / previous) * 100;
}

// Prices are newest first. Look beyond the page for the last row's previous close.
export function historicalRows(prices, start = 0, size = prices.length) {
  return prices.slice(start, start + size).map((item, offset) => {
    const index = start + offset;
    return {
      id: `${item.upd_Date}-${index}`,
      date: item.upd_Date,
      price: item.price,
      changePercent: calculateChange(item.price, prices[index + 1]?.price),
      open: item.Open,
      high: item.High,
      low: item.Low,
      volume: item.volume,
    };
  });
}

export function historicalCsv(prices) {
  const lines = ['"Date","CMP","Change(%)","Open","High","Low","Volume"'];
  for (const row of historicalRows(prices)) {
    const cells = [row.date, row.price, row.changePercent, row.open, row.high, row.low, row.volume];
    lines.push(cells.map((cell) =>
      `"${String(cell ?? "").replace(/"/g, '""').replace(/\r?\n|\r/g, " ")}"`,
    ).join(","));
  }
  return "\uFEFF" + lines.join("\r\n");
}
