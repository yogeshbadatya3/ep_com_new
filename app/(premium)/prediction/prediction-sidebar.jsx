"use client";

import { CommonSidebar } from "../../../components/common/common-sidebar";

export function PredictionSidebar({
  ariaLabel = "Prediction related links",
}) {
  return <CommonSidebar ariaLabel={ariaLabel} prefetch={false} deferIcons />;
}
