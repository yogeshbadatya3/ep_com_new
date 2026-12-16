import { StaticRoutePage } from "../../../static-route-page";
import { createRouteMetadata } from "../../../route-metadata";

export const metadata = createRouteMetadata("/user/profile");

export default function UserProfilePage() {
  return <StaticRoutePage path="/user/profile" />;
}
