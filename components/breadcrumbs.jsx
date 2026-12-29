import Link from "next/link";

export function Breadcrumbs({ breadcrumbs, light = false, className = "", prefetch }) {
  if (!breadcrumbs?.length) {
    return null;
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className={`mb-2 mb-md-3 position-relative z-1 overflow-hidden ${className}`.trim()}
    >
      <ol
        className="breadcrumb route-breadcrumb mb-0 hide-scrollbar"
        style={
          light
            ? { "--bs-breadcrumb-divider": '"/"', color: "#dceaff" }
            : undefined
        }
      >
        {breadcrumbs.map((crumb, index) => {
          const isActive = index === breadcrumbs.length - 1;

          return (
            <li
              className={`breadcrumb-item ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
              key={`${crumb.href}-${index}`}
            >
              {isActive ? (
                <>
                  <span
                    className={`d-inline-block py-1 text-truncate d-md-none${light ? " text-white" : ""}`}
                    style={{ maxWidth: "150px" }}
                  >
                    {crumb.label}
                  </span>
                  <span
                    className={`d-inline-block py-1 d-none d-md-block${light ? " text-white" : ""}`}
                  >
                    {crumb.label}
                  </span>
                </>
              ) : crumb.href ? (
                <Link
                  prefetch={prefetch}
                  className={`d-inline-block py-1${light ? " text-white-50" : ""}`}
                  href={crumb.href}
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className={`d-inline-block py-1${light ? " text-white-50" : ""}`}>
                  {crumb.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
