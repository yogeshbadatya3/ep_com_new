function positiveInteger(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

export function getSectorRanking(ranking) {
  const current = positiveInteger(ranking?.rank);
  const total = positiveInteger(ranking?.outOf ?? ranking?.peerCount);
  const peers = Array.isArray(ranking?.relatedStocks) ? ranking.relatedStocks : [];
  const stocks = [];

  for (const peer of peers) {
    const symbol = peer?.symbol?.trim();
    if (!symbol) continue;
    stocks.push({
      rank: positiveInteger(peer.rank),
      coCode: Number(peer.coCode),
      symbol,
      name: peer.companyName || symbol,
      href: `/share-price/${encodeURIComponent(symbol.toLowerCase()).replaceAll("%26", "&")}`,
      technicalRating: peer.technicalRating,
      fundamentalRating: peer.fundamentalRating,
      finalRating: peer.finalRating,
      marketCap: peer.mCap,
      marketCapType: peer.mCapType,
      price: peer.price,
    });
  }

  // The API may return only a subset of peers. Never infer a rank from row position.
  stocks.sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
  function linkFor(rank) {
    const stock = stocks.find((item) => item.rank === rank);
    return stock ? { rank, href: stock.href } : null;
  }

  const sectorRank = current && total && current <= total
    ? {
        current,
        total,
        previous: current > 1 ? linkFor(current - 1) : null,
        next: current < total ? linkFor(current + 1) : null,
      }
    : null;
  return { stocks, sectorRank };
}
