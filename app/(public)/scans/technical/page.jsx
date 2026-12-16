import { StaticRoutePage } from "../../../static-route-page";
import { createRouteMetadata } from "../../../route-metadata";

export const metadata = createRouteMetadata("/scans/technical");

export default function TechnicalScansPage() {
  return <StaticRoutePage path="/scans/technical" />;
}
