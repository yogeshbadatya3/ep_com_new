import { createShareImage } from "../../../share-image";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export function GET() {
  return createShareImage({
    title: "GIFT Nifty Live",
    subtitle: "SGX Nifty Price · Chart · Nifty Opening Signal",
  });
}
