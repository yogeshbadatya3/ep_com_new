import { StaticRoutePage } from "../../static-route-page";
import { createRouteMetadata } from "../../route-metadata";

export const metadata = createRouteMetadata("/scans");

export default function ScansPage() {
  return <StaticRoutePage path="/scans" />;
}
