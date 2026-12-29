// Version the URL because the previous, fixed-white SVG is cached for 30 days.
export const logoPath = "/images/EquityPandit.svg?v=2";

export function EquityPanditLogo({
  width = 121,
  height = 20,
  className = "",
  tone = "white",
  label = "EquityPandit",
  fetchPriority,
}) {
  return (
    <img
      src={logoPath}
      alt={label}
      className={`ep-wordmark ${className}`}
      data-tone={tone}
      width={width}
      height={height}
      fetchPriority={fetchPriority}
    />
  );
}
