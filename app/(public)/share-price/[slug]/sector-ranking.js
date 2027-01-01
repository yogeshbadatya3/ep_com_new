function positiveInteger(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function peerSymbol(peer, marketStock) {
  const symbol = String(peer?.symbol ?? "").trim();
  if (symbol) return symbol;
  const bseCode = positiveInteger(peer?.bseCode) ?? positiveInteger(marketStock?.bseCode);
  return bseCode ? String(bseCode) : "";
}

function stockHref(symbol) {
  return `/share-price/${encodeURIComponent(symbol.toLowerCase()).replaceAll("%26", "&")}`;
}

function rankedStocks(peers, market) {
  const stocks = [];
  for (const peer of peers) {
    const coCode = positiveInteger(peer?.coCode);
    const row = coCode ? market?.get(coCode) : null;
    const symbol = peerSymbol(peer, row);
    if (!symbol) continue;
    stocks.push({
      rank: positiveInteger(peer.rank),
      coCode,
      symbol,
      name: peer.companyName || symbol,
      href: stockHref(symbol),
      technicalRating: peer.technicalRating,
      fundamentalRating: peer.fundamentalRating,
      finalRating: peer.finalRating,
      marketCap: peer.mCap,
      marketCapType: peer.mCapType,
      price: peer.price ?? row?.price,
    });
  }
  return stocks.sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
}

export async function loadSectorRanking(ranking, coCode, loadMarketStocks) {
  const current = positiveInteger(ranking?.rank);
  const total = positiveInteger(ranking?.outOf ?? ranking?.peerCount);
  const peers = Array.isArray(ranking?.relatedStocks) ? ranking.relatedStocks : [];
  const needsMarket = peers.some((peer) =>
    peer && (!peerSymbol(peer) || (Number(peer.coCode) !== coCode && peer.price == null)),
  );
  const market = needsMarket ? loadMarketStocks() : Promise.resolve();
  const stocks = market.then((rows) => rankedStocks(peers, rows));
  if (!current || !total || current > total) return { stocks, sectorRank: null };

  async function linkFor(rank) {
    const peer = peers.find((item) => Number(item?.rank) === rank);
    if (!peer) return null;
    const symbol = peerSymbol(peer);
    const href = symbol ? stockHref(symbol) : (await stocks).find((stock) => stock.rank === rank)?.href;
    return href ? { rank, href } : null;
  }

  const previous = current > 1 ? await linkFor(current - 1) : null;
  const next = current < total ? await linkFor(current + 1) : null;
  return { stocks, sectorRank: { current, total, previous, next } };
}
