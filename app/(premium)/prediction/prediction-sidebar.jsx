"use client";

import { TopIndexPerformers } from "../../../components/common/top-index-performers";
import { IntradayTradersCard } from "../../../components/common/intraday-traders-card";

export function PredictionSidebar() {
  return (
    <div className="d-grid gap-3">
      <TopIndexPerformers />
      <IntradayTradersCard />
    </div>
  );
}
