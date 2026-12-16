"use client";

import { useEffect, useRef } from "react";

const InfoPopover = ({
  description,
  light = false,
  className = "text-secondary",
}) => {
  const buttonRef = useRef(null);
  const popoverRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const createPopover = async () => {
      if (!buttonRef.current || !isMounted) return;

      const { default: Popover } = await import("bootstrap/js/dist/popover");

      if (!isMounted || !buttonRef.current) return;

      popoverRef.current?.dispose();

      const isMobile = window.innerWidth < 768;

      popoverRef.current = new Popover(buttonRef.current, {
        placement: isMobile ? "bottom" : "right",
        trigger: isMobile ? "click" : "hover",
        container: "body",
        content: description,
        offset: [0, 8],

        popperConfig: (defaultConfig) => ({
          ...defaultConfig,

          modifiers: [
            ...(defaultConfig.modifiers || []).filter(
              (modifier) =>
                modifier.name !== "flip" && modifier.name !== "preventOverflow",
            ),

            {
              name: "preventOverflow",
              options: {
                boundary: "viewport",
                padding: 10,
              },
            },
          ],
        }),
      });
    };

    const handleResize = () => {
      const isMobile = window.innerWidth < 768;
      const currentPlacement = popoverRef.current?._config?.placement;

      const expectedPlacement = isMobile ? "bottom" : "right";

      if (currentPlacement !== expectedPlacement) {
        createPopover();
      }
    };

    createPopover();

    window.addEventListener("resize", handleResize);

    return () => {
      isMounted = false;

      window.removeEventListener("resize", handleResize);

      popoverRef.current?.dispose();
      popoverRef.current = null;
    };
  }, [description]);

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`btn btn-link p-0 ms-1 text-decoration-none ${className}`}
      style={light ? { color: "#fff" } : undefined}
      aria-label="More information"
      data-bs-toggle="popover"
    >
      <i className="fa-solid fa-circle-info" aria-hidden="true" />
    </button>
  );
};

export default InfoPopover;
