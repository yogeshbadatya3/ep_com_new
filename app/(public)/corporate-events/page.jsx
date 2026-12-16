import { StaticRoutePage } from "../../static-route-page";
import { createRouteMetadata } from "../../route-metadata";

export const metadata = createRouteMetadata("/corporate-events");

export default function CorporateEventsPage() {
  return <StaticRoutePage path="/corporate-events" />;
}
