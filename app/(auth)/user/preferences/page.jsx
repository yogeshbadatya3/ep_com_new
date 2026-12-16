import { StaticRoutePage } from "../../../static-route-page";
import { createRouteMetadata } from "../../../route-metadata";

export const metadata = createRouteMetadata("/user/preferences");

export default function UserPreferencesPage() {
  return <StaticRoutePage path="/user/preferences" />;
}
