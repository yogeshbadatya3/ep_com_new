// Keep the preload and the rendered photo on the same responsive variant.
export const homeHeroImageProps = {
  fill: true,
  quality: 88,
  sizes: "(max-width: 767px) 100vw, (max-width: 1199px) calc(41.67vw - 31px), calc(31.25vw - 42px)",
};

export function isHomeHeroPhoto(src) {
  return (
    typeof src === "string" &&
    /^https:\/\/www\.equitypandit\.com\/wp-content\/uploads\/[^?#]+\.(jpe?g|png|webp)$/i.test(src)
  );
}
