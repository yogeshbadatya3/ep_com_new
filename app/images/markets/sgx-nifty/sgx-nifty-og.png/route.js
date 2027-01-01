import { createShareImage } from "../../../share-image";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export function GET() {
  return createShareImage({
    title: "SGX Nifty Live",
    subtitle: "Now GIFT Nifty · Live Price · Timings · Nifty Opening Signal",
  });
}
