import { createRouteMetadata } from "../../route-metadata";
import { ScreenerLandingPage } from "./screener-landing-page";

export const metadata = createRouteMetadata("/screener");

export default function ScreenerPage() {
  return <ScreenerLandingPage description={metadata.description} />;
}
