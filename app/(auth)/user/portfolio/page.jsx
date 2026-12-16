import { StaticRoutePage } from "../../../static-route-page";
import { createRouteMetadata } from "../../../route-metadata";

export const metadata = createRouteMetadata("/user/portfolio");

export default function UserPortfolioPage() {
  return <StaticRoutePage path="/user/portfolio" />;
}
