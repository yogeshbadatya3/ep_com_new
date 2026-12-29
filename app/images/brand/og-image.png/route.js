import { createShareImage } from "../../share-image";

export const revalidate = 86400;

export function GET() {
  return createShareImage({
    title: "Stock Market Today",
    subtitle: "Live NSE & BSE Updates · News · IPOs · Screeners",
  });
}
