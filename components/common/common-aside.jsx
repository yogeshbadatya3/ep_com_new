export function CommonAside({
  children,
  className = "",
  contentClassName = "seo-side-stack",
  ariaLabel,
}) {
  return (
    <aside className={className} aria-label={ariaLabel}>
      {contentClassName ? (
        <div className={contentClassName}>{children}</div>
      ) : (
        children
      )}
    </aside>
  );
}
