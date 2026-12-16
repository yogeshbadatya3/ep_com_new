import { redirect } from "next/navigation";
import { createRouteMetadata } from "../../route-metadata";

export const metadata = createRouteMetadata("/historical-data");

export default function HistoricalDataPage() {
  redirect("/stockfact");
}
