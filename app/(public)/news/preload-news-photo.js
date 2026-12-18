import { preload } from "react-dom";
import { getImageProps } from "next/image";
import { isNewsPhotoOptimizable, newsHeroImageProps } from "../../../lib/page-data/home-hero.mjs";

export function preloadNewsPhoto(src, imageProps = newsHeroImageProps) {
  if (!isNewsPhotoOptimizable(src)) return;
  const { props } = getImageProps({ src, alt: "", ...imageProps });
  preload(props.src, {
    as: "image",
    imageSrcSet: props.srcSet,
    imageSizes: props.sizes,
    fetchPriority: "high",
  });
}
