import { Breadcrumbs } from "./breadcrumbs";

export function PageHeader({
  breadcrumbs,
  eyebrow,
  title,
  description,
  children,
  variant = "route",
  badge
}) {
  const isFii = variant === "fii" || variant === "ipo" || variant === "news" || variant === "about-us" || variant === "contact-us";

  return (
    <>
      <Breadcrumbs breadcrumbs={breadcrumbs} />

      <div className={isFii ? "fii-hero mb-3 p-3 p-md-4" : "card dashboard-card route-hero-card"}>
        <div className={isFii ? undefined : "card-body p-4 p-lg-5"}>
          {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
          <h1 className={isFii ? "mb-0" : "route-title mb-3"}>{title}</h1>
          {description ? (
            <p className={isFii ? "mt-2 mb-0" : "route-lead mb-0"}>{description}</p>
          ) : null}
          {badge}
        </div>
        {children}
      </div>
    </>
  );
}
