"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Only these pages show the full footer on phones.
const MOBILE_FULL_FOOTER_PATHS = ["/", "/prediction", "/giftnifty", "/sgxnifty"];

export function MarketMoversFooterVisibility({ children, mobileNav }) {
  const pathname = usePathname();
  const isMarketMoversPage = pathname?.startsWith("/screener/");
  const isCompactFooter = !MOBILE_FULL_FOOTER_PATHS.includes(pathname);

  return (
    <>
      <footer
        className={`footer${isCompactFooter ? " d-none d-md-block" : ""}`}
      >
        {children}
      </footer>
      {/* Phones get only the copyright line on the other pages. */}
      {isCompactFooter ? (
        <footer className="footer-copy d-md-none px-3">
          <span>
            @2026 - <Link href="/">Equitypandit Media Corp.</Link> All Right
            Reserved.
          </span>
        </footer>
      ) : null}
      <div className={isMarketMoversPage ? "d-none d-md-block" : undefined}>
        {mobileNav}
      </div>
    </>
  );
}
