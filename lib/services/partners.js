import "server-only";
import { createTimeoutSignal } from "./clients/api-timeout";


const DHAN_URL =
  "https://dhan-search-external.dhan.co/dhan/Scrip/Search/getScripSeoURL";

export async function getDhanScrip(isin) {
  if (!isin) {
    return null;
  }

  const { signal, cleanup } = createTimeoutSignal(1800);

  try {
    const response = await fetch(DHAN_URL, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ source: "W", data: { isin: [isin] } }),
      cache: "no-store",
      signal,
    });

    if (!response.ok) {
      return null;
    }

    return await response.json();
  } catch {
    return null;
  } finally {
    cleanup();
  }
}
