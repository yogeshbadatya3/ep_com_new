"use client";

import { useEffect, useRef, useState } from "react";

const DEFAULT_GAP = 16;

// Sidebar column that sticks from the xl breakpoint up. A sidebar taller than
// the screen scrolls with the page until its bottom comes into view and then
// stays put; a shorter one sticks just below the site header. `offsetSelectors`
// lists the sticky bars it should stay below. Children can size themselves to
// the space below those bars with `var(--sticky-offset)`.
const DEFAULT_OFFSET_SELECTORS = [".site-header"];

export function StickySidebar({
  as: Tag = "div",
  children,
  className = "",
  offsetSelectors = DEFAULT_OFFSET_SELECTORS,
  gap: GAP = DEFAULT_GAP,
  keepInViewport = false,
}) {
  const ref = useRef(null);
  const [top, setTop] = useState(GAP);
  const [offset, setOffset] = useState(GAP);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const bars = offsetSelectors
      .map((selector) => document.querySelector(selector))
      .filter(Boolean);

    function update() {
      // The site header slides away on scroll down ("header-hidden"); its
      // space is free then, so the sidebar moves up into it.
      const headerOffset =
        bars.reduce(
          (total, bar) =>
            total +
            (bar.classList.contains("header-hidden") ? 0 : bar.offsetHeight),
          0,
        ) + GAP;
      const bottomOffset = window.innerHeight - el.offsetHeight - GAP;
      setOffset(headerOffset);
      setTop(keepInViewport ? headerOffset : Math.min(headerOffset, bottomOffset));
    }

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (keepInViewport) bars.forEach((bar) => observer.observe(bar));
    const classObserver = new MutationObserver(update);
    bars.forEach((bar) =>
      classObserver.observe(bar, {
        attributes: true,
        attributeFilter: ["class"],
      }),
    );
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      classObserver.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [offsetSelectors, GAP, keepInViewport]);

  return (
    <Tag
      ref={ref}
      className={`sticky-xl-top ${className}`.trim()}
      style={{
        top,
        zIndex: 1,
        "--sticky-offset": `${offset}px`,
        ...(keepInViewport && {
          maxHeight: `calc(100dvh - var(--sticky-offset) - ${GAP}px)`,
          overflowY: "auto",
          scrollbarWidth: "none",
        }),
      }}
    >
      {children}
    </Tag>
  );
}
