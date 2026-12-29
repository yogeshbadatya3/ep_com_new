import { siteUrl } from "../lib/routes";

export function BreadcrumbJsonLd({ breadcrumbs }) {
  if (!breadcrumbs?.length) return null;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@id": decodeURI(
          `${siteUrl}${crumb.href === "/" ? "/" : crumb.href}`,
        ),
        name: crumb.label,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
      }}
    />
  );
}
