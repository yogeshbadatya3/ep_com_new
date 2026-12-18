"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutLink as Link } from "./layout-link";
import { useTransition } from "react";

const DEFAULT_PAGE_SIZE = 25;
const PAGE_SIZE_OPTIONS = [25, 50, 100];

export function Pagination({
  currentPage = 1,
  totalPages = 1,
  totalRecords = 0,
  perPage = DEFAULT_PAGE_SIZE,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  baseUrl = "",
  queryParams = {},
  getPageHref,
  serverPagination = false,
  loading = false,
  itemLabel = "stocks",
  onPageChange,
  onPageSizeChange,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const allowedPageSizes = pageSizeOptions
    .map(Number)
    .filter((size) => Number.isFinite(size) && size > 0);
  const minimumPageSize = Math.min(...allowedPageSizes);

  const activePageSize = allowedPageSizes.includes(Number(perPage))
    ? Number(perPage)
    : allowedPageSizes[0] || DEFAULT_PAGE_SIZE;

  const isLoading = loading || isPending;

  const firstRecord =
    totalRecords === 0 ? 0 : (currentPage - 1) * activePageSize + 1;

  const lastRecord = Math.min(currentPage * activePageSize, totalRecords);

  function getPageItems() {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    if (currentPage <= 3) {
      return [1, 2, 3, "ellipsis", totalPages];
    }

    if (currentPage >= totalPages - 2) {
      return [1, "ellipsis", totalPages - 2, totalPages - 1, totalPages];
    }

    return [1, "ellipsis", currentPage, "ellipsis", totalPages];
  }

  /*
   * Build URL for page navigation.
   *
   * Current filters are preserved.
   * Current perPage is also preserved.
   */
  function getPageUrl(page) {
    if (getPageHref) {
      return getPageHref(page);
    }

    const params = new URLSearchParams(searchParams.toString());

    Object.entries(queryParams).forEach(([key, value]) => {
      if (
        !params.has(key) &&
        value !== undefined &&
        value !== null &&
        value !== ""
      ) {
        params.set(key, String(value));
      }
    });

    params.set("perPage", String(activePageSize));
    params.set("page", String(page));

    const query = params.toString();

    return `${baseUrl || pathname}${query ? `?${query}` : ""}`;
  }

  function handlePageClick(event, page) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    if (isLoading || page < 1 || page > totalPages) {
      event.preventDefault();
      return;
    }
    if (onPageChange) {
      event.preventDefault();
      onPageChange(page);
      return;
    }

    if (serverPagination) {
      return;
    }

    event.preventDefault();
    startTransition(() => {
      router.push(getPageUrl(page), { scroll: false });
    });
  }

  function handlePageSizeChange(value) {
    const nextPageSize = Number(value);

    if (!allowedPageSizes.includes(nextPageSize)) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());

    Object.entries(queryParams).forEach(([key, value]) => {
      if (
        !params.has(key) &&
        value !== undefined &&
        value !== null &&
        value !== ""
      ) {
        params.set(key, String(value));
      }
    });

    params.set("perPage", String(nextPageSize));
    params.set("page", "1");

    const query = params.toString();
    const url = `${baseUrl || pathname}${query ? `?${query}` : ""}`;

    if (onPageSizeChange) {
      onPageSizeChange(nextPageSize);
      return;
    }

    if (baseUrl || getPageHref) {
      startTransition(() => {
        router.push(url, { scroll: false });
      });
      return;
    }

    startTransition(() => {
      router.push(url, { scroll: false });
    });
  }

  const pageItems = getPageItems();
  const shouldShowPageNavigation =
    Number(totalRecords) >
    (Number.isFinite(minimumPageSize) ? minimumPageSize : DEFAULT_PAGE_SIZE);

  return (
    <div className="">
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        {/* ================================================================
            RESULTS COUNT
        ================================================================= */}
        <div className="fw-semibold text-muted small">
          Showing {firstRecord} to {lastRecord} of {totalRecords} {itemLabel}
        </div>

        {/* ================================================================
            PAGINATION + PAGE SIZE
        ================================================================= */}
        <div className="d-flex align-items-center gap-2 overflow-auto pb-1 pb-md-0">
          {shouldShowPageNavigation ? (
            <nav
              aria-label="Pagination"
              className="d-flex align-items-center gap-2"
            >
              {/* Previous */}
              {currentPage > 1 ? (
                <Link
                  href={getPageUrl(currentPage - 1)}
                  onClick={(event) => handlePageClick(event, currentPage - 1)}
                  className={`btn btn-sm btn-outline-secondary d-inline-flex align-items-center justify-content-center ${
                    isLoading ? "pe-none opacity-50" : ""
                  }`}
                  aria-label="Previous page"
                  aria-disabled={isLoading}
                >
                  <i className="fa-solid fa-chevron-left" aria-hidden="true" />
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center justify-content-center"
                  disabled
                  aria-label="Previous page"
                >
                  <i className="fa-solid fa-chevron-left" aria-hidden="true" />
                </button>
              )}

              {/* Page Numbers */}
              {pageItems.map((item, index) =>
                item === "ellipsis" ? (
                  <span
                    key={`ellipsis-${index}`}
                    className="px-1 small fw-bold text-muted"
                  >
                    ...
                  </span>
                ) : (
                  <Link
                    key={item}
                    href={getPageUrl(item)}
                    onClick={(event) => handlePageClick(event, item)}
                    aria-current={item === currentPage ? "page" : undefined}
                    className={`btn btn-sm fw-bold ${
                      item === currentPage
                        ? "btn-primary"
                        : "btn-outline-secondary"
                    } ${isLoading ? "pe-none opacity-50" : ""}`}
                  >
                    {item}
                  </Link>
                ),
              )}

              {/* Next */}
              {currentPage < totalPages ? (
                <Link
                  href={getPageUrl(currentPage + 1)}
                  onClick={(event) => handlePageClick(event, currentPage + 1)}
                  className={`btn btn-sm btn-outline-secondary d-inline-flex align-items-center justify-content-center ${
                    isLoading ? "pe-none opacity-50" : ""
                  }`}
                  aria-label="Next page"
                  aria-disabled={isLoading}
                >
                  <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center justify-content-center"
                  disabled
                  aria-label="Next page"
                >
                  <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                </button>
              )}
            </nav>
          ) : null}

          {/* ================================================================
              ROWS PER PAGE
          ================================================================= */}
          {shouldShowPageNavigation ? (
            <select
              name="perPage"
              className="form-select form-select-sm w-auto fw-semibold"
              value={activePageSize}
              onChange={(event) => handlePageSizeChange(event.target.value)}
              aria-label="Rows per page"
              disabled={isLoading}
            >
              {allowedPageSizes.map((option) => (
                <option value={option} key={option}>
                  {option} / page
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </div>
    </div>
  );
}
