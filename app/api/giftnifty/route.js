import { NextResponse } from "next/server";
import {
  getGiftNiftyQuote,
  getNiftyFutureQuote,
} from "../../../lib/services/derivatives";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const [gift, future] = await Promise.all([
      fetchGiftNiftyData(),
      fetchNiftyFuture(),
    ]);

    return NextResponse.json(
      {
        gift,
        future,
        prediction:
          gift && future
            ? generatePredictionMessage(Number(gift.Price), Number(future.LTP))
            : null,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { gift: null, future: null, prediction: null },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}

async function fetchGiftNiftyData() {
  return getGiftNiftyQuote(0);
}

async function fetchNiftyFuture() {
  return getNiftyFutureQuote(0);
}

function generatePredictionMessage(giftPrice, niftyFuturePrice) {
  const diff = Math.floor(giftPrice - niftyFuturePrice);

  if (diff > 5) {
    return {
      text: "Current Gift Nifty levels indicate that Nifty will open around",
      value: `${diff} pts. positive`,
      className: "text-success",
      suffix: " in the next trading session.",
    };
  }

  if (diff < -5) {
    return {
      text: "Current Gift Nifty levels indicate that Nifty will open around",
      value: `${Math.abs(diff)} pts. negative`,
      className: "text-danger",
      suffix: " in the next trading session.",
    };
  }

  return {
    text: "Current Gift Nifty levels indicate that Nifty will open flat in the next trading session.",
    value: "",
    className: "",
    suffix: "",
  };
}
