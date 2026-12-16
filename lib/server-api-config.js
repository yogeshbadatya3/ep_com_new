import "server-only";

function envValue(names, fallback = "") {
  for (const name of names) {
    const value = process.env[name]?.trim();

    if (value) {
      return value.replace(/\/+$/, "");
    }
  }

  return fallback.replace(/\/+$/, "");
}

export const CMOTS_ORIGIN = envValue(
  ["CMOTS_ORIGIN", "CMOTS_BASE_URL"]
);
export const ACCORD_ORIGIN = envValue(["ACCORD_ORIGIN"]);
export const ACCORDTOKEN = envValue(["ACCORDTOKEN", "ACCORD_TOKEN"]);
export const EP_ORIGIN = envValue(
  ["EP_ORIGIN"]
);
export const EPTOKEN = envValue(["EPTOKEN"]);
export const UNICORN_V1_ORIGIN = normalizeUnicornOrigin(
  envValue(["UNICORN_V1_ORIGIN", "NODE_HOST"]),
);
export const WORDPRESS_API = envValue(["WORDPRESS_API"]);
export const WORDPRESS_DATA_TOKEN = envValue(["WORDPRESS_DATA_TOKEN"]);

export function apiUrl(origin, path = "") {
  return `${origin}/${String(path).replace(/^\/+/, "")}`;
}

function normalizeUnicornOrigin(origin) {
  const value = String(origin).replace(/\/+$/, "");

  if (/\/v1$/i.test(value)) {
    return value;
  }

  return `${value}/v1`;
}
