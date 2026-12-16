"use client";

import { startTransition, useEffect, useState } from "react";

import { CompanyRow } from "./company-row";

// The full list is too large to send as HTML, so these rows are added in the
// browser once the page has loaded.
export function DeferredCompanyRows({ companies }) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    startTransition(() => setIsReady(true));
  }, []);

  return isReady
    ? companies.map((company) => (
        <CompanyRow key={company.co_code} company={company} />
      ))
    : null;
}
