// Article pages have their own loading and navigation behavior.
export function isNewsListing(pathname) {
  return /^\/latest-news(?:\/[^/]+)?\/?$/.test(pathname);
}

export const categoryPageSize = 10;

// Keep the lead image preload and the visible thumbnail on the same variant.
export const categoryImageProps = {
  width: 480,
  height: 270,
  sizes: "(max-width: 767px) 33vw, (max-width: 1199px) 25vw, 19vw",
};
