import "server-only";

import { fetchEquitypanditRows } from "./clients/equitypandit-client";

export const fiiDiiRevalidate = 900;

const endpoints = {
  cash: "cash-fii-dii-activity",
  fno: "f-and-o-fii-dii-activity",
  sebi: "sebi-fii-dii-activity",
};

export function getFiiDiiActivity({
  year,
  month,
  type = "cash",
  revalidate = fiiDiiRevalidate,
  timeoutMs = 8000,
} = {}) {
  return fetchEquitypanditRows(`explore/${endpoints[type] ?? endpoints.cash}`, {
    params: { year, month },
    revalidate,
    timeoutMs,
  });
}

export function getCashFiiDiiActivity(options) {
  return getFiiDiiActivity({ ...options, type: "cash" });
}

export function getFnoFiiDiiActivity(options) {
  return getFiiDiiActivity({ ...options, type: "fno" });
}

export function getSebiFiiDiiActivity(options) {
  return getFiiDiiActivity({ ...options, type: "sebi" });
}
