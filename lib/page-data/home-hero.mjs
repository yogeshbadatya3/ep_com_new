// Keep the preload and the rendered photo on the same responsive variant.
export const homeHeroImageProps = {
  fill: true,
  quality: 88,
  // Include a plain vw value for the tablet column so Next also generates
  // the 384px candidate. Desktop uses 5/12 of the 9/12 column, less gutters.
  sizes: "(max-width: 767px) 100vw, (max-width: 1199px) 42vw, calc(31vw - 40px)",
};

export function isHomeHeroPhoto(src) {
  return (
    typeof src === "string" &&
    /^https:\/\/www\.equitypandit\.com\/wp-content\/uploads\/[^?#]+\.(jpe?g|png|webp)$/i.test(src)
  );
}
