"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

// Native lazy loading can fetch all ten covers on the first screen on a
// slow connection. The sections already reserve the full image dimensions.
export function useHomeSectionImages() {
  const ref = useRef(null);
  const [nearby, setNearby] = useState(false);

  useEffect(() => {
    if (!ref.current || !("IntersectionObserver" in window)) {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setNearby(true);
      }
    }, { rootMargin: "800px 0px" });

    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return [ref, nearby];
}

export function HomeSectionImage({ nearby, alt, ...props }) {
  const photo = <Image {...props} alt={alt} />;
  return nearby ? photo : <noscript>{photo}</noscript>;
}
