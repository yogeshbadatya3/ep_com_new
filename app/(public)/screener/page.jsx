import { createRouteMetadata } from "../../route-metadata";
import { getSeoKeywords } from "../../../lib/seo-keywords";
import { ScreenerLandingPage } from "./screener-landing-page";

const routeMetadata = createRouteMetadata("/screener");
const pageTitle = "Stock Screener: NSE & BSE Stock Filters | EquityPandit";
const pageDescription =
  "Screen NSE and BSE stocks by price, gainers, volume, circuits and technical signals. Explore market movers and stock lists on EquityPandit.";

export const metadata = {
  ...routeMetadata,
  title: { absolute: pageTitle },
  description: pageDescription,
  keywords: getSeoKeywords([
    "stock screener",
    "NSE stock screener",
    "BSE stock screener",
    "top gainers and losers",
    "most active stocks",
    "technical stock scans",
  ]),
  openGraph: {
    ...routeMetadata.openGraph,
    title: pageTitle,
    description: pageDescription,
  },
  twitter: {
    ...routeMetadata.twitter,
    title: pageTitle,
    description: pageDescription,
  },
};

export default function ScreenerPage() {
  return <ScreenerLandingPage description={metadata.description} />;
}
