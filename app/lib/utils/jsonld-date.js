/** Format a date as an ISO 8601 UTC timestamp with an explicit offset. */
export function toJsonLdDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;

  return date.toISOString().replace(/\.\d{3}Z$/, "+00:00");
}
