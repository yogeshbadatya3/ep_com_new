"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Pagination } from "./Pagination";

const EMPTY_ARRAY = [];
const DEFAULT_PAGE_SIZE_OPTIONS = [25, 50, 100];
const SEARCH_DEBOUNCE_MS = 300;
// Filter panel for server-filtered tables (same look as the share-price
// filters): a "FILTERS" header with CLEAR ALL, a search box and collapsible
// checkbox groups. The search term goes to ?<paramName> (debounced); each checked
// option is added to its group's param (?sector=A&sector=B). ?page is dropped
// so results start at page 1; other params are kept. Below xl the panel opens
// as an offcanvas from a "Filters" button.
//
// filters: [{ paramName, title, values: string[],
//             options: [{ value, label?, count? }] }]
export function CommonTableSearch({
  initialQuery = "",
  paramName = "q",
  label = "Search",
  placeholder = "Search",
  filters = EMPTY_ARRAY,
  countLabel = ["item", "items"],
  ariaLabel = "Table filters",
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialQuery);
  const [showMobile, setShowMobile] = useState(false);
  // One accordion group open at a time; starts on the first group in use,
  // or the first group when nothing is selected.
  const [openFilter, setOpenFilter] = useState(
    () =>
      (filters.find((filter) => filter.values?.length) ?? filters[0])
        ?.paramName ?? "",
  );
  const [optionSearch, setOptionSearch] = useState({});
  const lastPushed = useRef(initialQuery);
  const inputId = `${paramName}-table-search`;
  const panelId = `${paramName}-table-filters`;

  // Checked boxes update at once; the server props catch up after navigation.
  const valuesKey = JSON.stringify(filters.map((filter) => filter.values));
  const [selected, setSelected] = useState(() => getSelected(filters));
  useEffect(() => {
    setSelected(getSelected(filters));
    // valuesKey stands in for filters, which is a new array every render.
  }, [valuesKey]);

  const selectedCount = Object.values(selected).reduce(
    (total, values) => total + values.length,
    0,
  );
  const hasActiveFilters = Boolean(value.trim()) || selectedCount > 0;

  const replaceParams = (updates) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    Object.entries(updates).forEach(([key, nextValue]) => {
      params.delete(key);
      if (Array.isArray(nextValue)) {
        nextValue.forEach((item) => params.append(key, item));
      } else if (nextValue) {
        params.set(key, nextValue);
      }
    });

    const query = params.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  };

  // The URL term changed from outside (e.g. a filter chip removed it): show it.
  useEffect(() => {
    if (initialQuery === lastPushed.current) return;
    lastPushed.current = initialQuery;
    setValue(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const term = value.trim();
    if (term === lastPushed.current) return;

    const timer = setTimeout(() => {
      lastPushed.current = term;
      replaceParams({ [paramName]: term });
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
    // replaceParams only reads the deps listed here.
  }, [value, paramName, pathname, router, searchParams]);

  const toggleOption = (filterParam, option) => {
    const current = selected[filterParam] || EMPTY_ARRAY;
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    // Send any pending search text along so it is not lost.
    const term = value.trim();
    lastPushed.current = term;
    setSelected((state) => ({ ...state, [filterParam]: next }));
    replaceParams({ [paramName]: term, [filterParam]: next });
  };

  const clearAll = () => {
    lastPushed.current = "";
    setValue("");
    setSelected(getSelected(filters.map((f) => ({ ...f, values: [] }))));
    replaceParams(
      Object.fromEntries([
        [paramName, ""],
        ...filters.map((filter) => [filter.paramName, []]),
      ]),
    );
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-outline-primary btn-sm d-xl-none d-inline-flex align-items-center gap-2"
        onClick={() => setShowMobile(true)}
        aria-controls={panelId}
        aria-expanded={showMobile}
      >
        <i className="fa-solid fa-sliders" aria-hidden="true" />
        Filters
      </button>

      {showMobile ? (
        <button
          type="button"
          className="offcanvas-backdrop show d-xl-none border-0 p-0"
          // Above the sticky site header (z-index 1200), which would
          // otherwise cover the top of the drawer
          style={{ zIndex: "calc(var(--site-header-z-index) + 1)" }}
          onClick={() => setShowMobile(false)}
          aria-label="Close filters"
        />
      ) : null}

      <form
        id={panelId}
        role="search"
        aria-label={ariaLabel}
        action={pathname}
        method="get"
        onSubmit={(event) => event.preventDefault()}
        className={
          showMobile
            ? "offcanvas offcanvas-end show d-xl-none"
            : "d-none d-xl-block"
        }
        style={
          showMobile
            ? {
                "--bs-offcanvas-width": "min(380px, 92vw)",
                "--bs-offcanvas-zindex": "calc(var(--site-header-z-index) + 2)",
              }
            : undefined
        }
      >
        <div
          className={
            showMobile
              ? "offcanvas-body p-0 border rounded-0"
              : "border rounded-0 "
          }
        >
          <div className="d-flex align-items-center justify-content-between px-3 py-3 py-md-2 border-bottom">
            <strong className="flex-shrink-0">FILTERS</strong>
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-link p-0 small fw-semibold text-primary text-decoration-none text-nowrap flex-shrink-0"
                onClick={clearAll}
                disabled={!hasActiveFilters}
              >
                <small>CLEAR ALL</small>
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm d-inline-flex d-xl-none align-items-center justify-content-center flex-shrink-0 p-0"
                style={{ width: 32, height: 32 }}
                onClick={() => setShowMobile(false)}
                aria-label="Close filters"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-3 border-bottom">
            <label
              htmlFor={inputId}
              className="d-flex align-items-center gap-2 border rounded p-2 mb-0"
            >
              <span className="visually-hidden">{label}</span>
              <i
                className="fa-solid fa-magnifying-glass text-secondary"
                aria-hidden="true"
              />
              <input
                id={inputId}
                type="search"
                name={paramName}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder={placeholder}
                className="form-control form-control-sm border-0 shadow-none p-0"
                autoComplete="off"
              />
            </label>
          </div>

          {/* Collapsible groups, same accordion as the share-price filters */}
          <div className="accordion accordion-flush">
            {filters.map((filter) => {
              const checked = selected[filter.paramName] || EMPTY_ARRAY;
              const isOpen = openFilter === filter.paramName;
              const bodyId = `${filter.paramName}-filter-options`;
              const needle = (optionSearch[filter.paramName] || "")
                .trim()
                .toLowerCase();
              const visibleOptions = needle
                ? filter.options.filter((option) =>
                    String(option.label ?? option.value)
                      .toLowerCase()
                      .includes(needle),
                  )
                : filter.options;

              return (
                <div className="accordion-item" key={filter.paramName}>
                  <h2 className="accordion-header">
                    <button
                      type="button"
                      className={`accordion-button text-body shadow-none${isOpen ? "" : " collapsed"}`}
                      onClick={() =>
                        setOpenFilter((current) =>
                          current === filter.paramName ? "" : filter.paramName,
                        )
                      }
                      aria-expanded={isOpen}
                      aria-controls={bodyId}
                    >
                      <strong>{filter.title}</strong>
                    </button>
                  </h2>

                  {/* Kept in the DOM when closed so the no-JS form submits it */}
                  <div
                    id={bodyId}
                    className={`accordion-collapse${isOpen ? " show" : " collapse"}`}
                  >
                    <div className="accordion-body p-3">
                      {filter.options.length > 8 ? (
                        <input
                          type="search"
                          value={optionSearch[filter.paramName] || ""}
                          onChange={(event) =>
                            setOptionSearch((state) => ({
                              ...state,
                              [filter.paramName]: event.target.value,
                            }))
                          }
                          placeholder={`Search ${filter.title.toLowerCase()}`}
                          className="form-control form-control-sm mb-2"
                          aria-label={`Search ${filter.title.toLowerCase()}`}
                        />
                      ) : null}

                      <fieldset
                        className="border-0 m-0 p-0 overflow-auto"
                        style={{ maxHeight: 280 }}
                      >
                        <legend className="visually-hidden">
                          {filter.title}
                        </legend>
                        {visibleOptions.length ? (
                          visibleOptions.map((option) => {
                            const isChecked = checked.includes(option.value);

                            return (
                              <label
                                key={option.value}
                                className="d-flex align-items-start gap-2 py-2 mb-0"
                                style={{ cursor: "pointer" }}
                              >
                                <input
                                  className="form-check-input m-0 mt-1 flex-shrink-0"
                                  type="checkbox"
                                  name={filter.paramName}
                                  value={option.value}
                                  checked={isChecked}
                                  onChange={() =>
                                    toggleOption(filter.paramName, option.value)
                                  }
                                />
                                <small
                                  className={`flex-grow-1 ${isChecked ? "text-primary fw-semibold" : "text-body"}`}
                                >
                                  {option.label ?? option.value}
                                </small>
                                {option.count !== undefined ? (
                                  <small className="text-secondary text-nowrap">
                                    {option.count}{" "}
                                    {option.count === 1
                                      ? countLabel[0]
                                      : countLabel[1]}
                                  </small>
                                ) : null}
                              </label>
                            );
                          })
                        ) : (
                          <div className="small text-secondary py-2">
                            No {filter.title.toLowerCase()} found.
                          </div>
                        )}
                      </fieldset>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </>
  );
}

function getSelected(filters) {
  return Object.fromEntries(
    filters.map((filter) => [filter.paramName, filter.values || EMPTY_ARRAY]),
  );
}

export function CommonTable({
  columns = [],
  mobileColumns,
  headerGroups = [],
  data = [],
  caption,
  tableTitle,
  emptyTitle = "No Data Found",
  emptyMessage,
  emptyActionLabel,
  onEmptyAction,
  rowClassName,
  // Optional (row) => ({ key, label }). A full-width heading row is shown
  // before each run of rows with the same key, e.g. one per date.
  getRowGroup,
  // Optional content between data rows, outside sorting and pagination counts.
  renderBeforeRow,
  pagination = false,
  pageSize = 25,
  pageSizeOptions = [25, 50, 100],
  itemLabel = "records",
  paginationResetKey,
  currentPage: controlledCurrentPage,
  getPageHref,
  onPageSizeChange,
  paginationSummary,
  paginationTotalPages,
  paginationTotalRecords,
  onPageChange,
  containerClassName = "",
  containerStyle,
  responsiveClassName = "",
  tableClassName = "",
  tableStyle,
  scrollable = false,
  syncPaginationWithUrl = true,
  compactMobile = true,
  compactAllScreens = false,
  hideHeader = false,
  baseUrl,
  queryParams,
  serverPagination,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = syncPaginationWithUrl ? useSearchParams() : null;
  const paginationQuery = searchParams?.toString() ?? "";
  const tableColumns = Array.isArray(columns) ? columns : EMPTY_ARRAY;
  const tableRows = Array.isArray(data) ? data : EMPTY_ARRAY;
  const tableHeaderGroups = Array.isArray(headerGroups)
    ? headerGroups
    : EMPTY_ARRAY;
  const tablePageSizeOptions =
    Array.isArray(pageSizeOptions) && pageSizeOptions.length
      ? pageSizeOptions
      : DEFAULT_PAGE_SIZE_OPTIONS;
  const minimumPageSize = Math.min(
    ...tablePageSizeOptions
      .map(Number)
      .filter((size) => Number.isFinite(size) && size > 0),
  );
  const defaultPageSize = Number(pageSize) || DEFAULT_PAGE_SIZE_OPTIONS[0];
  const [currentPage, setCurrentPage] = useState(1);
  const [activePageSize, setActivePageSize] = useState(defaultPageSize);
  const [mobileMetricIndex, setMobileMetricIndex] = useState(0);
  const pageSizeOptionsKey = tablePageSizeOptions.join(",");
  const isControlledPagination = controlledCurrentPage !== undefined;
  const isServerPagination = serverPagination === true;
  const effectivePageSize = isServerPagination
    ? defaultPageSize
    : activePageSize;
  const totalRecords = paginationTotalRecords ?? tableRows.length;
  const shouldPaginate =
    pagination &&
    tableRows.length > 0 &&
    Number(totalRecords) > effectivePageSize;
  const shouldShowPaginationFooter = pagination && tableRows.length > 0;
  const totalPages = shouldPaginate
    ? Math.max(
        1,
        Number(paginationTotalPages) ||
          Math.ceil(totalRecords / effectivePageSize),
      )
    : 1;
  const requestedPage = isControlledPagination
    ? Number(controlledCurrentPage) || 1
    : currentPage;
  const resolvedCurrentPage = Math.min(Math.max(requestedPage, 1), totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [tableRows.length, paginationResetKey]);

  useEffect(() => {
    setActivePageSize(defaultPageSize);
  }, [defaultPageSize]);

  useEffect(() => {
    if (!pagination || isControlledPagination || !syncPaginationWithUrl) return;

    function restorePaginationFromUrl() {
      const params = new URLSearchParams(paginationQuery);
      const urlPageSize = Number(params.get("perPage"));
      const urlPage = Number(params.get("page"));

      setActivePageSize(
        pageSizeOptionsKey.split(",").map(Number).includes(urlPageSize)
          ? urlPageSize
          : defaultPageSize,
      );
      setCurrentPage(Number.isInteger(urlPage) && urlPage > 0 ? urlPage : 1);
    }

    restorePaginationFromUrl();
  }, [
    paginationQuery,
    defaultPageSize,
    isControlledPagination,
    pageSizeOptionsKey,
    pagination,
    syncPaginationWithUrl,
  ]);

  function updatePaginationUrl(page, nextPageSize = activePageSize) {
    if (!syncPaginationWithUrl) return;

    const params = new URLSearchParams(paginationQuery);
    if (page > 1) params.set("page", String(page));
    else params.delete("page");
    if (nextPageSize !== pageSize) params.set("perPage", String(nextPageSize));
    else params.delete("perPage");
    const query = params.toString();
    router.push(`${pathname}${query ? `?${query}` : ""}`, {
      scroll: false,
    });
  }

  function changeClientPage(page) {
    if (isServerPagination && typeof onPageChange === "function") {
      onPageChange(page);
      return;
    }

    setCurrentPage(page);
    updatePaginationUrl(page);
  }

  const visibleData = useMemo(() => {
    if (!shouldPaginate || isServerPagination) {
      return tableRows;
    }

    const start = (resolvedCurrentPage - 1) * effectivePageSize;

    return tableRows.slice(start, start + effectivePageSize);
  }, [
    effectivePageSize,
    isServerPagination,
    resolvedCurrentPage,
    shouldPaginate,
    tableRows,
  ]);

  const pageItems = getPageItems(resolvedCurrentPage, totalPages);
  const firstVisible = shouldPaginate
    ? (resolvedCurrentPage - 1) * effectivePageSize + 1
    : 0;
  const lastVisible = shouldPaginate
    ? Math.min(resolvedCurrentPage * effectivePageSize, totalRecords)
    : tableRows.length;
  const hasHeaderGroups = tableHeaderGroups.length > 0;
  const groupedSubColumns = hasHeaderGroups
    ? tableHeaderGroups.reduce((subColumns, group) => {
        (group.columns || []).forEach((columnKey) => {
          const column = tableColumns.find(
            (currentColumn) => currentColumn.key === columnKey,
          );

          if (column) {
            subColumns.push(column);
          }
        });

        return subColumns;
      }, [])
    : [];
  const resolvedMobileColumns =
    Array.isArray(mobileColumns) && mobileColumns.length
      ? mobileColumns
      : tableColumns;
  const hasCustomMobileColumns = resolvedMobileColumns.some((column) =>
    String(column.headerClassName || "").includes("d-md-none"),
  );
  const showCompactMobile =
    compactMobile &&
    !hasCustomMobileColumns &&
    resolvedMobileColumns.length > 1;
  const primaryMobileColumn = resolvedMobileColumns[0];
  const mobileMetricColumns = resolvedMobileColumns.slice(1);
  const mobileMetricColumn =
    mobileMetricColumns[mobileMetricIndex % mobileMetricColumns.length];
  // Text columns can opt into wrapping (and a wider cell) on mobile;
  // numeric columns stay on one line.
  const mobileMetricWraps = Boolean(mobileMetricColumn?.mobileWrap);
  const mobilePrimaryWidth = mobileMetricWraps ? "50%" : "70%";
  const mobileMetricWidth = mobileMetricWraps ? "50%" : "30%";
  const mobileMetricTitle =
    mobileMetricColumn?.mobileTitle ??
    (typeof mobileMetricColumn?.title === "string"
      ? mobileMetricColumn.title
      : (mobileMetricColumn?.key ?? "Metric"));

  function renderExtraRow(index, colSpan) {
    const content = renderBeforeRow?.(index, visibleData.length);
    if (!content) return null;
    return (
      <tr>
        <td className="px-0 py-3" colSpan={colSpan}>{content}</td>
      </tr>
    );
  }

  function renderGroupRow(row, index, colSpan) {
    if (typeof getRowGroup !== "function") return null;

    const group = getRowGroup(row || {});
    const previousGroup =
      index > 0 ? getRowGroup(visibleData[index - 1] || {}) : null;
    if (!group || group.key === previousGroup?.key) return null;

    return (
      <tr className="common-table-group-row">
        <th
          scope="colgroup"
          colSpan={colSpan}
          className="px-3 py-3 small fw-normal"
        >
          {group.label}
        </th>
      </tr>
    );
  }

  function renderCell(column, row, absoluteIndex) {
    const safeRow = row || {};
    const content = column.render
      ? column.render(safeRow, absoluteIndex)
      : (safeRow[column.key] ?? "-");

    return content;
  }

  return (
    <div
      className={`overflow-hidden border shadow-none ${containerClassName}`.trim()}
      style={containerStyle}
    >
      {showCompactMobile ? (
        <div className={compactAllScreens ? "d-block" : "d-md-none"}>
          <table className="table table-sm table-hover align-middle mb-0 common-table w-100 table-fixed">
            {caption && (
              <caption className="visually-hidden">{caption}</caption>
            )}
            {!hideHeader && (
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky-top fw-bold small text-nowrap px-3"
                    style={{ width: mobilePrimaryWidth }}
                  >
                    {primaryMobileColumn.title}
                  </th>
                  <th
                    scope="col"
                    className={`sticky-top fw-bold small text-end px-3 ${
                      mobileMetricWraps ? "text-wrap" : "text-nowrap"
                    }`}
                    style={{ width: mobileMetricWidth }}
                  >
                    {mobileMetricColumns.length > 1 ? (
                      <button
                        className="bg-transparent border-0 p-0 text-body-emphasis fw-bold"
                        type="button"
                        onClick={() =>
                          setMobileMetricIndex(
                            (index) => (index + 1) % mobileMetricColumns.length,
                          )
                        }
                        aria-label={`Showing ${mobileMetricTitle}. Click to show the next column.`}
                      >
                        {/* <span className="me-1" aria-hidden="true">
                      {"<>"}
                    </span> */}
                        <span className="me-1" aria-hidden="true">
                          ‹›
                        </span>
                        {mobileMetricTitle}
                      </button>
                    ) : (
                      mobileMetricTitle
                    )}
                  </th>
                </tr>
              </thead>
            )}
            <tbody>
              {visibleData.length ? (
                visibleData.map((row, index) => {
                  const safeRow = row || {};
                  const absoluteIndex = shouldPaginate
                    ? (resolvedCurrentPage - 1) * activePageSize + index
                    : index;
                  const PrimaryCell =
                    primaryMobileColumn.cellTag === "th" ? "th" : "td";

                  return (
                    <Fragment key={`${safeRow.id ?? "row"}-${absoluteIndex}`}>
                      {renderExtraRow(index, 2)}
                      {renderGroupRow(safeRow, index, 2)}
                      <tr>
                        <PrimaryCell
                          scope={PrimaryCell === "th" ? "row" : undefined}
                          className="px-3 py-3 text-start text-break align-middle"
                          style={{ width: mobilePrimaryWidth, maxWidth: 0 }}
                        >
                          {renderCell(
                            primaryMobileColumn,
                            safeRow,
                            absoluteIndex,
                          )}
                        </PrimaryCell>
                        <td
                          className={`px-3 py-3 text-end align-middle ${
                            mobileMetricWraps
                              ? "text-wrap text-break"
                              : "text-nowrap"
                          }`}
                          style={{ width: mobileMetricWidth, maxWidth: 0 }}
                        >
                          {renderCell(
                            mobileMetricColumn,
                            safeRow,
                            absoluteIndex,
                          )}
                        </td>
                      </tr>
                    </Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={2} className="text-center py-5 text-muted">
                    <div className="fw-semibold">{emptyTitle}</div>
                    {emptyMessage && (
                      <small className="d-block mt-1">{emptyMessage}</small>
                    )}
                    {emptyActionLabel && onEmptyAction && (
                      <button
                        type="button"
                        className="btn btn-link mt-2 p-0 text-success text-decoration-none"
                        onClick={onEmptyAction}
                      >
                        {emptyActionLabel}
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : null}

      <div
        className={`table-responsive common-table-responsive${
          hasHeaderGroups ? " common-table-responsive-grouped" : ""
        }${!scrollable || tableRows.length <= 10 ? " common-table-responsive-fit" : ""}${showCompactMobile ? (compactAllScreens ? " d-none" : " d-none d-md-block") : ""} ${responsiveClassName}`.trim()}
      >
        <table
          className={`table table-sm table-hover align-middle mb-0 common-table${
            hasHeaderGroups ? " common-table-grouped" : ""
          } ${tableClassName}`.trim()}
          style={tableStyle}
        >
          {caption && <caption className="visually-hidden">{caption}</caption>}
          {tableColumns.some((column) => column.style) ? (
            <colgroup>
              {tableColumns.map((column) => (
                <col key={column.key} style={column.style} />
              ))}
            </colgroup>
          ) : null}

          {!hideHeader && (
            <thead>
              {tableTitle && (
                <tr>
                  <th
                    colSpan={Math.max(tableColumns.length, 1)}
                    className="p-3 text-center"
                  >
                    <h5 className="mb-0"> {tableTitle} </h5>{" "}
                  </th>
                </tr>
              )}

              {hasHeaderGroups ? (
                <>
                  <tr>
                    {tableHeaderGroups.map((group) => (
                      <th
                        key={group.key || group.title}
                        scope={group.columns?.length ? "colgroup" : "col"}
                        colSpan={group.columns?.length || undefined}
                        rowSpan={group.rowSpan}
                        className={getHeaderClassName(
                          group.headerClassName,
                          "p-3 text-center",
                        )}
                      >
                        {group.title}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    {groupedSubColumns.map((column) => (
                      <th
                        key={column.key}
                        scope="col"
                        className={getHeaderClassName(column.headerClassName)}
                      >
                        {column.title}
                      </th>
                    ))}
                  </tr>
                </>
              ) : (
                <tr>
                  {tableColumns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      className={getHeaderClassName(column.headerClassName)}
                      style={column.style}
                    >
                      {column.title}
                    </th>
                  ))}
                </tr>
              )}
            </thead>
          )}
          <tbody>
            {visibleData.length > 0 ? (
              visibleData.map((row, index) => {
                const safeRow = row || {};
                const absoluteIndex = shouldPaginate
                  ? (resolvedCurrentPage - 1) * activePageSize + index
                  : index;

                return (
                  <Fragment key={`${safeRow.id ?? "row"}-${absoluteIndex}`}>
                    {renderExtraRow(index, tableColumns.length)}
                    {renderGroupRow(
                      safeRow,
                      index,
                      Math.max(tableColumns.length, 1),
                    )}
                    <tr
                      className={
                        typeof rowClassName === "function"
                          ? rowClassName(safeRow, absoluteIndex)
                          : rowClassName
                      }
                    >
                      {tableColumns.map((column) => {
                        const Cell = column.cellTag === "th" ? "th" : "td";

                        return (
                          <Cell
                            key={column.key}
                            scope={column.cellTag === "th" ? "row" : undefined}
                            className={
                              (column.cellClassNameKey &&
                                safeRow[column.cellClassNameKey]) ||
                              column.cellClassName ||
                              "p-3 fw-normal"
                            }
                            style={column.style}
                          >
                            {renderCell(column, safeRow, absoluteIndex)}
                          </Cell>
                        );
                      })}
                    </tr>
                  </Fragment>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={Math.max(tableColumns.length, 1)}
                  className="text-center py-5 text-muted"
                >
                  <div className="fw-semibold">{emptyTitle}</div>
                  {emptyMessage && (
                    <small className="d-block mt-1">{emptyMessage}</small>
                  )}
                  {emptyActionLabel && onEmptyAction && (
                    <button
                      type="button"
                      className="btn btn-link mt-2 p-0 text-success text-decoration-none"
                      onClick={onEmptyAction}
                    >
                      {emptyActionLabel}
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {shouldShowPaginationFooter ? (
        <div className="common-table-footer border-top py-2 px-3">
          <Pagination
            currentPage={resolvedCurrentPage}
            totalPages={totalPages}
            totalRecords={totalRecords}
            perPage={effectivePageSize}
            pageSizeOptions={tablePageSizeOptions}
            itemLabel={itemLabel}
            baseUrl={baseUrl}
            queryParams={queryParams}
            getPageHref={getPageHref}
            serverPagination={isServerPagination}
            onPageChange={
              onPageChange ||
              (isServerPagination ? undefined : changeClientPage)
            }
            onPageSizeChange={
              onPageSizeChange
                ? (nextPageSize) => {
                    setActivePageSize(nextPageSize);
                    setCurrentPage(1);
                    onPageSizeChange(nextPageSize);
                  }
                : isServerPagination
                  ? undefined
                  : (nextPageSize) => {
                      setActivePageSize(nextPageSize);
                      setCurrentPage(1);
                      if (!isControlledPagination && syncPaginationWithUrl) {
                        updatePaginationUrl(1, nextPageSize);
                      }
                    }
            }
          />
        </div>
      ) : null}

      {false ? (
        <div className="common-table-footer d-flex flex-column flex-md-row gap-3 align-items-md-center justify-content-between border-top px-3 py-2">
          <p className="mb-0 small fw-semibold text-muted">
            {paginationSummary
              ? paginationSummary({
                  firstVisible,
                  lastVisible,
                  total: totalRecords,
                })
              : `Showing ${firstVisible} to ${lastVisible} of ${totalRecords} ${itemLabel}`}
          </p>

          <div className="d-flex flex-wrap align-items-center gap-3">
            <label className="d-flex align-items-center gap-2 text-nowrap small fw-semibold text-muted">
              Per page
              <select
                className="form-select form-select-sm w-auto fw-semibold"
                value={activePageSize}
                onChange={(event) => {
                  const nextPageSize = Number(event.target.value);
                  setActivePageSize(nextPageSize);
                  setCurrentPage(1);
                  onPageSizeChange?.(nextPageSize);
                  if (!onPageSizeChange && !isControlledPagination) {
                    updatePaginationUrl(1, nextPageSize);
                  }
                }}
                aria-label="Records per page"
              >
                {tablePageSizeOptions.map((option) => (
                  <option value={option} key={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <nav aria-label={`${itemLabel} pagination`}>
              <ul className="pagination pagination-sm mb-0 flex-wrap">
                <li
                  className={`page-item${resolvedCurrentPage === 1 ? " disabled" : ""}`}
                >
                  {getPageHref ? (
                    <Link
                      className="page-link"
                      href={getPageHref(Math.max(1, resolvedCurrentPage - 1))}
                      aria-disabled={resolvedCurrentPage === 1}
                      aria-label="Previous page"
                    >
                      ‹
                    </Link>
                  ) : (
                    <button
                      className="page-link"
                      type="button"
                      onClick={() =>
                        changeClientPage(Math.max(1, resolvedCurrentPage - 1))
                      }
                      disabled={resolvedCurrentPage === 1}
                      aria-label="Previous page"
                    >
                      ‹
                    </button>
                  )}
                </li>

                {pageItems.map((item, index) =>
                  item === "ellipsis" ? (
                    <li
                      className="page-item disabled"
                      key={`ellipsis-${index}`}
                    >
                      <span className="page-link">…</span>
                    </li>
                  ) : (
                    <li
                      className={`page-item${item === resolvedCurrentPage ? " active" : ""}`}
                      key={item}
                    >
                      {getPageHref ? (
                        <Link
                          className="page-link"
                          href={getPageHref(item)}
                          aria-current={
                            item === resolvedCurrentPage ? "page" : undefined
                          }
                        >
                          {item}
                        </Link>
                      ) : (
                        <button
                          className="page-link"
                          type="button"
                          onClick={() => changeClientPage(item)}
                          aria-current={
                            item === resolvedCurrentPage ? "page" : undefined
                          }
                        >
                          {item}
                        </button>
                      )}
                    </li>
                  ),
                )}

                <li
                  className={`page-item${resolvedCurrentPage === totalPages ? " disabled" : ""}`}
                >
                  {getPageHref ? (
                    <Link
                      className="page-link"
                      href={getPageHref(
                        Math.min(totalPages, resolvedCurrentPage + 1),
                      )}
                      aria-disabled={resolvedCurrentPage === totalPages}
                      aria-label="Next page"
                    >
                      ›
                    </Link>
                  ) : (
                    <button
                      className="page-link"
                      type="button"
                      onClick={() =>
                        changeClientPage(
                          Math.min(totalPages, resolvedCurrentPage + 1),
                        )
                      }
                      disabled={resolvedCurrentPage === totalPages}
                      aria-label="Next page"
                    >
                      ›
                    </button>
                  )}
                </li>
              </ul>
            </nav>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function getHeaderClassName(className, fallback = "p-3") {
  return `sticky-top fw-bold small text-nowrap ${className || fallback}`;
}

function getPageItems(currentPage, totalPages) {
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
