"use client";

import { useCallback, useMemo, useRef, useState } from "react";

export function useFastInitialData({
  initialData = [],
  mapItem = (item) => item,
  pageSize
} = {}) {
  const initialItems = useMemo(
    () => initialData.map(mapItem),
    [initialData, mapItem]
  );
  const hasInitialItems = initialItems.length > 0;
  const shouldSkipInitialFetch = useRef(hasInitialItems);

  const [items, setItems] = useState(initialItems);
  const [isLoading, setIsLoading] = useState(!hasInitialItems);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(
    typeof pageSize === "number" ? initialItems.length === pageSize : true
  );

  const skipInitialFetchOnce = useCallback(() => {
    if (!shouldSkipInitialFetch.current) {
      return false;
    }

    shouldSkipInitialFetch.current = false;
    setIsLoading(false);
    return true;
  }, []);

  return {
    items,
    setItems,
    isLoading,
    setIsLoading,
    page,
    setPage,
    hasMore,
    setHasMore,
    skipInitialFetchOnce
  };
}
