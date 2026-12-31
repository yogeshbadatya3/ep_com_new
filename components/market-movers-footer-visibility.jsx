"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Only these pages show the full footer on phones.
const MOBILE_FULL_FOOTER_PATHS = ["/", "/prediction", "/giftnifty", "/sgxnifty"];

export function MarketMoversFooterVisibility({ children, mobileNav }) {
  const pathname = usePathname();
  const isMarketMoversPage = pathname?.startsWith("/screener/");
  const isCompactFooter = !MOBILE_FULL_FOOTER_PATHS.includes(pathname);
  const year = new Date().toLocaleDateString("en-IN", {
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
  const copyright = (
    <span>
      @{year} - <Link href="/">Equitypandit Media Corp.</Link> All Right Reserved.
    </span>
  );

  return (
    <>
      <footer
        className={`footer${isCompactFooter ? " d-none d-md-block" : ""}`}
      >
        {children}
        <div className="footer-copy">{copyright}</div>
      </footer>
      {/* Phones get only the copyright line on the other pages. */}
      {isCompactFooter ? (
        <footer className="footer-copy d-md-none px-3">
          {copyright}
        </footer>
      ) : null}
      <div className={isMarketMoversPage ? "d-none d-md-block" : undefined}>
        {mobileNav}
      </div>
    </>
  );
}
