// Keep stock symbols, article slugs and pagination out of campaign names.
function idtPageName(pathname) {
  const [section, page] = (pathname || "/").split(/[?#]/, 1)[0]
    .toLowerCase().split("/").filter(Boolean);
  if (!section) return "home";

  const includePage =
    ["list", "screener", "indices", "news", "user"].includes(section) ||
    (section === "ipo" && ["open", "closed", "upcoming"].includes(page));
  const name = includePage && page ? `${section}_${page}` : section;
  return name.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "home";
}

export function idtUrl(pathname, type, placement) {
  const source = `${idtPageName(pathname)}_${placement || type}`.toUpperCase();
  const params = new URLSearchParams({
    sr: source,
    utm_source: source,
    utm_medium: "EPCOM",
    utm_campaign: "REDIRECT",
    utm_id: "EPCOM",
    utm_content: type.toUpperCase(),
  });
  return `https://idt.equitypandit.in/?${params}`;
}
