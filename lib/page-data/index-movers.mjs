export function stockPoints(indexValue, weightage, dailyChange) {
  if (!(indexValue > 0) || ![indexValue, weightage, dailyChange].every(Number.isFinite)) {
    return null;
  }
  return indexValue * (weightage / 100) * (dailyChange / 100);
}

export function getIndexMovers(indexValue, stocks) {
  const groups = new Map();
  const rising = [];
  const falling = [];
  const other = [];
  let added = 0;
  let removed = 0;
  let covered = 0;

  for (const stock of stocks) {
    const points = stockPoints(indexValue, stock.weightage, stock.percent);
    const row = { ...stock, points };
    if (points !== null) covered++;
    if (points > 0) {
      rising.push(row);
      added += points;
    } else if (points < 0) {
      falling.push(row);
      removed += points;
    } else {
      other.push(row);
    }

    const name = stock.sector || "Unclassified";
    if (!groups.has(name)) {
      groups.set(name, { name, rows: [], sum: 0, count: 0 });
    }
    const group = groups.get(name);
    group.rows.push(row);
    // Weightage is irrelevant here. A reported 0% still counts in the mean.
    if (Number.isFinite(stock.percent)) {
      group.sum += stock.percent;
      group.count++;
    }
  }

  const sectors = Array.from(groups.values(), ({ name, rows, sum, count }) => ({
    name, rows, count, percent: count ? sum / count : null,
  })).sort((a, b) => (b.percent ?? -Infinity) - (a.percent ?? -Infinity));

  return {
    rising: rising.sort((a, b) => b.points - a.points),
    falling: falling.sort((a, b) => a.points - b.points),
    other,
    covered,
    added: covered ? added : null,
    removed: covered ? removed : null,
    net: covered ? added + removed : null,
    sectors,
  };
}
