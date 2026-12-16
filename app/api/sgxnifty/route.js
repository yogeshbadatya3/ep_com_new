import { NextResponse } from "next/server";
import {
  getGiftNiftyQuote,
  getNiftyFutureQuote,
} from "../../../lib/services/derivatives";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const sgx = await fetchSgxNiftyData();
    const prediction = sgx ? await fetchNiftyPrediction(sgx.Price) : null;

    return NextResponse.json(
      { sgx, prediction },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { sgx: null, prediction: null },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}

async function fetchSgxNiftyData() {
  const row = await getGiftNiftyQuote(0);

  return row ?? null;
}

async function fetchNiftyPrediction(sgxPrice) {
  const row = await getNiftyFutureQuote(0);

  if (!row?.LTP) return null;
  return {
    ...generatePredictionMessage(Number(sgxPrice), Number(row.LTP)),
    future: row,
  };
}

function generatePredictionMessage(sgxPrice, niftyFutPrice) {
  const diff = Math.floor(sgxPrice - niftyFutPrice);

  if (diff > 5) {
    return {
      text: "SGX Nifty indicates that Nifty will open around",
      value: `${formatInteger(diff)} pts. positive`,
      className: "text-success",
      suffix: " in the next trading session.",
    };
  }

  if (diff < -5) {
    return {
      text: "SGX Nifty indicates that Nifty will open around",
      value: `${formatInteger(Math.abs(diff))} pts. negative`,
      className: "text-danger",
      suffix: " in the next trading session.",
    };
  }

  return {
    text: "SGX Nifty indicates that Nifty will open flat in the next trading session.",
    value: "",
    className: "",
    suffix: "",
  };
}

function formatInteger(value) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(
    value,
  );
}
