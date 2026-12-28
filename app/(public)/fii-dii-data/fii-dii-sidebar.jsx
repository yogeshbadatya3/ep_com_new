"use client";

import { IntradayTradersCard } from "../../../components/common/intraday-traders-card";
import { TopIndexPerformers } from "../../../components/common/top-index-performers";
import { HomeAdBanner } from "../../../components/home-ad-banner";

export default function FiiDiiSidebar() {
  return (
    <div className="d-grid gap-3">
      <TopIndexPerformers />
      <HomeAdBanner format="rectangle" />
      <IntradayTradersCard />
    </div>
  );
}
