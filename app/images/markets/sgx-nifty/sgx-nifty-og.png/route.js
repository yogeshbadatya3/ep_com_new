import { createShareImage } from "../../../share-image";

export const revalidate = 86400;

export function GET() {
  return createShareImage({
    title: "SGX Nifty Live",
    subtitle: "Now GIFT Nifty · Live Price · Timings · Nifty Opening Signal",
  });
}
