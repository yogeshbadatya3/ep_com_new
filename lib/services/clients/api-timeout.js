import "server-only";

export function createTimeoutSignal(timeoutMs = 8000) {
  const safeTimeoutMs = Math.max(Number(timeoutMs) || 8000, 1);

  if (
    typeof AbortSignal !== "undefined" &&
    typeof AbortSignal.timeout === "function"
  ) {
    return {
      signal: AbortSignal.timeout(safeTimeoutMs),
      cleanup() {},
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), safeTimeoutMs);

  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timeout);
    },
  };
}
