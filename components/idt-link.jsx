"use client";

import { usePathname } from "next/navigation";
import { idtUrl } from "../lib/idt-tracking.mjs";

export function IdtLink({ type = "link", placement, children, ...props }) {
  const pathname = usePathname();
  return (
    <a {...props} href={idtUrl(pathname, type, placement)}>
      {children}
    </a>
  );
}
