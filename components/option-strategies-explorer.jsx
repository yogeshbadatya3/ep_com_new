"use client";

import { useEffect, useId, useRef, useState } from "react";

const categories = [
  { key: "bullish", title: "Bullish Strategies", badge: "bg-success" },
  { key: "bearish", title: "Bearish Strategies", badge: "bg-danger" },
  { key: "neutral", title: "Neutral Strategies", badge: "bg-primary" },
];

const strategies = [
  {
    name: "Long Call",
    category: "bullish",
    legs: [[1, "C", 100, 4]],
    view: "Strongly bullish; expecting a sharp rise.",
    build:
      "Buy one at-the-money (ATM) or slightly out-of-the-money (OTM) call.",
    when: "Before breakouts, results or events when you expect a fast upward move and want capped risk.",
    risk: "Time decay (theta) hurts every day. Loss is the full premium if spot stays below the strike. Implied-volatility (IV) crush after events reduces value.",
    notes:
      "Choose a strike and expiry that give the expected move enough time. Delta and vega are positive; theta is negative.",
  },
  {
    name: "Short Put",
    category: "bullish",
    legs: [[-1, "P", 95, 2]],
    view: "Mildly bullish to neutral; comfortable owning the underlying at a lower price.",
    build: "Sell one OTM put, ideally cash-secured or margin-backed.",
    when: "When you think support will hold and want to earn premium or potentially buy at a lower effective price.",
    risk: "Large downside risk if the market falls sharply. Margin requirements can be high. A hedge and defined risk controls matter.",
    notes:
      "Positive theta and negative vega. A farther OTM long put can turn this into a defined-risk bull put spread.",
  },
  {
    name: "Bull Call Spread",
    category: "bullish",
    legs: [
      [1, "C", 100, 4],
      [-1, "C", 110, 1],
    ],
    view: "Moderately bullish, with an upside target.",
    build:
      "Buy a lower-strike call and sell a higher-strike call with the same expiry. This is usually a net debit.",
    when: "When you expect a steady rise to a target and want to reduce the cost of a long call.",
    risk: "Loss is limited to the net debit. Profit is capped at the higher strike.",
    notes:
      "Maximum profit is reached at or above the higher strike. Theta and vega exposure are generally lower than a long call.",
  },
  {
    name: "Bull Put Spread",
    category: "bullish",
    legs: [
      [-1, "P", 100, 4],
      [1, "P", 90, 1],
    ],
    view: "Moderately bullish; the underlying is expected to stay above the short put strike.",
    build:
      "Sell a higher-strike put and buy a lower-strike put with the same expiry. This is usually a net credit.",
    when: "When you expect the market to hold or rise and want a premium strategy with defined risk.",
    risk: "Maximum loss is the spread width minus the credit received.",
    notes:
      "Positive theta. An exit plan can help manage risk before expiry; assignment rules depend on the contract.",
  },
  {
    name: "Call Backspread",
    category: "bullish",
    legs: [
      [-1, "C", 100, 4],
      [2, "C", 105, 2],
    ],
    view: "Very bullish; positioned for a sharp upward move.",
    build:
      "Sell one lower-strike call and buy two higher-strike calls, usually for a small debit or credit.",
    when: "Ahead of a possible explosive upside move when you want upside exposure beyond the long strikes.",
    risk: "The greatest loss can occur around the long-call strike. A moderate rise may be worse than either a small move or a large rally.",
    notes:
      "The payoff depends on strikes and premiums. Check the expiry payoff and break-even levels before entering.",
  },
  {
    name: "Covered Call",
    category: "bullish",
    legs: [
      [1, "S", 100, 0],
      [-1, "C", 105, 2],
    ],
    view: "Neutral to mildly bullish; willing to hold the underlying and sell it at a target price.",
    build:
      "Buy or hold one unit of the underlying and sell one call against it.",
    when: "When you already own the underlying and are willing to cap upside above the call strike for premium income.",
    risk: "The underlying can fall substantially; the call premium only provides a small buffer. Upside is capped above the call strike.",
    notes:
      "The stock leg uses normalized spot 100. The example excludes dividends, financing, taxes and transaction costs.",
  },
  {
    name: "Synthetic Long Stock",
    category: "bullish",
    legs: [
      [1, "C", 100, 4],
      [-1, "P", 100, 4],
    ],
    view: "Bullish; seeks stock-like exposure using options.",
    build: "Buy a call and sell a put at the same strike and expiry.",
    when: "When seeking directional exposure through options and understanding the margin and downside risk of the short put.",
    risk: "The position can lose substantially if the underlying falls. The short put may require significant margin.",
    notes:
      "At expiry, matched call and put strikes can create stock-like payoff; financing, dividends and early exercise can affect real positions.",
  },
  {
    name: "Bull Call Ladder",
    category: "bullish",
    legs: [
      [1, "C", 90, 11],
      [-1, "C", 100, 4],
      [-1, "C", 110, 1],
    ],
    view: "Moderately bullish within a target range; a sharp rally beyond the upper short call can hurt.",
    build:
      "Buy one lower-strike call and sell calls at two higher strikes, all with the same expiry.",
    when: "Only when the intended price range and the risk from a large upside move are understood.",
    risk: "Risk can become theoretically unlimited above the highest short call because two calls are sold against one long call.",
    notes:
      "This ratio strategy is not a simple limited-risk bullish spread. Size and hedge the extra short call deliberately.",
  },
  {
    name: "Long Put",
    category: "bearish",
    legs: [[1, "P", 100, 4]],
    view: "Strongly bearish; expecting a sharp fall.",
    build: "Buy one ATM or slightly OTM put.",
    when: "Ahead of a possible breakdown or as a hedge for a long portfolio.",
    risk: "Loss is limited to the premium paid, which can be lost if the underlying stays above the strike. Theta decay works against the position.",
    notes:
      "Delta is negative and vega is positive. A long put is sometimes used as portfolio insurance.",
  },
  {
    name: "Short Call",
    category: "bearish",
    legs: [[-1, "C", 105, 2]],
    view: "Mildly bearish to neutral; the underlying is expected to stay below the strike.",
    build:
      "Sell one OTM call. An uncovered short call has substantial risk; a covered call has different payoff characteristics.",
    when: "When you expect resistance to hold. Covered calls are sometimes used by investors who already own the underlying.",
    risk: "An uncovered short call has theoretically unlimited loss if the underlying rallies.",
    notes:
      "Positive theta and negative vega. A higher-strike long call can cap risk by converting it into a bear call spread.",
  },
  {
    name: "Bear Put Spread",
    category: "bearish",
    legs: [
      [1, "P", 100, 4],
      [-1, "P", 90, 1],
    ],
    view: "Moderately bearish, with a downside target.",
    build:
      "Buy a higher-strike put and sell a lower-strike put with the same expiry. This is usually a net debit.",
    when: "When you expect a controlled decline and want to reduce the cost of a long put.",
    risk: "Loss is limited to the net debit. Profit is capped below the short put strike.",
    notes:
      "The short put reduces premium cost but limits gains if the underlying falls well below its strike.",
  },
  {
    name: "Bear Call Spread",
    category: "bearish",
    legs: [
      [-1, "C", 100, 4],
      [1, "C", 110, 1],
    ],
    view: "Moderately bearish; the underlying is expected to stay below the short call.",
    build:
      "Sell a lower-strike call and buy a higher-strike call with the same expiry. This is usually a net credit.",
    when: "When you expect the market to stay flat or fall and want a credit strategy with defined risk.",
    risk: "Maximum loss is the spread width minus the credit received if the underlying rises above the long call.",
    notes:
      "The long call limits upside risk if the underlying rallies sharply.",
  },
  {
    name: "Put Backspread",
    category: "bearish",
    legs: [
      [-1, "P", 100, 4],
      [2, "P", 95, 2],
    ],
    view: "Very bearish; positioned for a sharp downside move.",
    build:
      "Sell one higher-strike put and buy two lower-strike puts, often for a small debit or credit.",
    when: "Ahead of a possible sharp market fall or breakdown.",
    risk: "The greatest loss can occur around the long-put strike. A moderate decline may be worse than either a small move or a crash.",
    notes:
      "The payoff depends on strikes and premiums. Check expiry payoff and break-even levels before entering.",
  },
  {
    name: "Synthetic Short Stock",
    category: "bearish",
    legs: [
      [-1, "C", 100, 4],
      [1, "P", 100, 4],
    ],
    view: "Bearish; seeks stock-like downside exposure using options.",
    build: "Sell a call and buy a put at the same strike and expiry.",
    when: "When seeking bearish directional exposure and understanding short-call risk and option margin.",
    risk: "Loss can be theoretically unlimited if the underlying rallies because of the short call.",
    notes:
      "At expiry, matched call and put strikes can create short-stock-like payoff; financing, dividends and early exercise can affect real positions.",
  },
  {
    name: "Bear Put Ladder",
    category: "bearish",
    legs: [
      [1, "P", 110, 11],
      [-1, "P", 100, 4],
      [-1, "P", 90, 2],
    ],
    view: "Moderately bearish within a target range; a sharp fall below the lower short put can hurt.",
    build:
      "Buy one higher-strike put and sell puts at two lower strikes, all with the same expiry.",
    when: "Only when the expected downside range and risk from a further sharp fall are understood.",
    risk: "Loss can become substantial below the lower short put because two puts are sold against one long put.",
    notes:
      "This ratio structure is not a simple limited-risk bearish spread. Size and hedge the extra short put deliberately.",
  },
  {
    name: "Short Straddle",
    category: "neutral",
    legs: [
      [-1, "C", 100, 4],
      [-1, "P", 100, 4],
    ],
    view: "Neutral; expects very little movement around the strike.",
    build: "Sell an ATM call and an ATM put with the same strike and expiry.",
    when: "Only when expecting a narrow range and understanding the substantial risk of a sharp move.",
    risk: "Loss can be very large: theoretically unlimited on the upside and substantial on the downside. Margin requirements can be high.",
    notes:
      "Maximum expiry profit occurs at the strike. A sudden market move can quickly overwhelm the premium received.",
  },
  {
    name: "Short Strangle",
    category: "neutral",
    legs: [
      [-1, "C", 105, 2],
      [-1, "P", 95, 2],
    ],
    view: "Neutral; expects the underlying to stay between two strikes.",
    build: "Sell an OTM call and an OTM put with the same expiry.",
    when: "When expecting range-bound movement and understanding the risk beyond both short strikes.",
    risk: "Loss can be substantial or theoretically unlimited on the upside. Margin requirements can be high.",
    notes:
      "The profit zone is wider than a short straddle but the credit is usually smaller. Plan for a tested strike.",
  },
  {
    name: "Iron Condor",
    category: "neutral",
    legs: [
      [-1, "P", 95, 2],
      [1, "P", 90, 1],
      [-1, "C", 105, 2],
      [1, "C", 110, 1],
    ],
    view: "Neutral; expects the underlying to stay inside a range.",
    build:
      "Combine a bull put spread and a bear call spread, using the same expiry.",
    when: "In a sideways market when you want defined risk on both sides.",
    risk: "Maximum loss is the wider wing minus the net credit, reached beyond a protective long strike.",
    notes:
      "The wings cap risk in the theoretical expiry payoff. Actual margin, execution, and exit costs vary.",
  },
  {
    name: "Iron Butterfly",
    category: "neutral",
    legs: [
      [-1, "C", 100, 4],
      [-1, "P", 100, 4],
      [1, "C", 110, 1],
      [1, "P", 90, 1],
    ],
    view: "Neutral; expects the underlying to finish near the centre strike.",
    build: "Sell an ATM straddle and buy an OTM call and put as protection.",
    when: "When expecting very little movement and seeking a defined-risk structure.",
    risk: "Risk is capped by the protective wings, but even a moderate move can create a loss.",
    notes:
      "The credit is often higher than an iron condor, but the profitable expiry range is narrower.",
  },
  {
    name: "Long Call Butterfly",
    category: "neutral",
    legs: [
      [1, "C", 90, 11],
      [-2, "C", 100, 4],
      [1, "C", 110, 1],
    ],
    view: "Neutral; expects the underlying to finish near the middle strike.",
    build:
      "Buy one lower-strike call, sell two middle-strike calls, and buy one higher-strike call.",
    when: "As a limited-risk position when you have a specific expiry target.",
    risk: "Loss is limited to the net debit. The potential profit zone is narrow.",
    notes:
      "The payoff peaks near the middle strike at expiry. Confirm all legs use the same expiry.",
  },
  {
    name: "Long Straddle",
    category: "neutral",
    legs: [
      [1, "C", 100, 4],
      [1, "P", 100, 4],
    ],
    view: "Expects a big move but is unsure of the direction.",
    build: "Buy an ATM call and an ATM put with the same strike and expiry.",
    when: "Ahead of a possible large move, such as an event, while accounting for implied volatility.",
    risk: "Loss is limited to the combined premium, which can be lost if the underlying stays near the strike. IV may fall after an event.",
    notes:
      "The move must exceed the combined premium for expiry profit. Long vega and gamma; negative theta.",
  },
  {
    name: "Long Strangle",
    category: "neutral",
    legs: [
      [1, "C", 105, 2],
      [1, "P", 95, 2],
    ],
    view: "Expects a very large move in either direction.",
    build: "Buy an OTM call and an OTM put with the same expiry.",
    when: "When expecting a large move but seeking a lower initial premium than a straddle.",
    risk: "Loss is limited to the combined premium, which can be lost if the underlying stays between the break-evens.",
    notes:
      "It generally needs a larger move than a straddle to become profitable. Implied volatility and time to expiry matter.",
  },
  {
    name: "Long Put Butterfly",
    category: "neutral",
    legs: [
      [1, "P", 110, 11],
      [-2, "P", 100, 4],
      [1, "P", 90, 2],
    ],
    view: "Neutral; expects the underlying to finish near the middle strike.",
    build:
      "Buy one higher-strike put, sell two middle-strike puts, and buy one lower-strike put.",
    when: "When targeting a specific expiry price with limited risk.",
    risk: "Loss is limited to the net debit. The profitable expiry range is narrow.",
    notes:
      "The payoff peaks near the middle strike at expiry. Confirm the strikes are spaced as intended.",
  },
  {
    name: "Calendar Spread",
    category: "neutral",
    calendar: true,
    legs: [
      [1, "C", 100, 6, "Later expiry"],
      [-1, "C", 100, 4, "Near expiry"],
    ],
    view: "Often neutral near the short option’s expiry; seeks faster time decay in the near option than the longer-dated option.",
    build:
      "Buy a longer-dated option and sell a nearer-dated option of the same type and strike.",
    when: "When expecting the underlying to remain near the strike through the near expiry, while the longer-dated option retains time value.",
    risk: "A long calendar debit is at risk. The actual payoff depends on implied volatility, time remaining, and the underlying price when the near option expires.",
    notes:
      "The chart is a conceptual near-expiry illustration, not a calculated payoff. The two legs have different expiries, so a single-expiry intrinsic-value chart would be misleading.",
  },
  {
    name: "Long Condor",
    category: "neutral",
    legs: [
      [1, "C", 90, 11],
      [-1, "C", 100, 4],
      [-1, "C", 110, 1],
      [1, "C", 120, 0.5],
    ],
    view: "Neutral; expects the underlying to finish within a defined middle range.",
    build:
      "Buy one lower-strike call, sell one call at each of two middle strikes, and buy one higher-strike call, all with the same expiry.",
    when: "When expecting a range at expiry and seeking a limited-risk structure.",
    risk: "Loss is limited to the net debit. Maximum profit is limited to the middle region and depends on strikes and premiums.",
    notes:
      "The example uses equally spaced strikes. Actual condors can use different widths and payoff shapes.",
  },
];

const strategyOrder = [
  "Long Call",
  "Short Put",
  "Bull Call Spread",
  "Bull Put Spread",
  "Call Backspread",
  "Covered Call",
  "Synthetic Long Stock",
  "Bull Call Ladder",
  "Long Put",
  "Short Call",
  "Bear Put Spread",
  "Bear Call Spread",
  "Put Backspread",
  "Synthetic Short Stock",
  "Bear Put Ladder",
  "Long Straddle",
  "Short Straddle",
  "Long Strangle",
  "Short Strangle",
  "Iron Condor",
  "Iron Butterfly",
  "Long Call Butterfly",
  "Long Put Butterfly",
  "Calendar Spread",
  "Long Condor",
];

function payoffAt(legs, spot) {
  return legs.reduce((total, [quantity, type, strike, premium]) => {
    const intrinsic =
      type === "C"
        ? Math.max(spot - strike, 0)
        : type === "P"
          ? Math.max(strike - spot, 0)
          : spot - strike;
    return total + quantity * (intrinsic - premium);
  }, 0);
}

function getStrategyStats(strategy) {
  const { legs } = strategy;
  if (strategy.calendar) return null;
  const strikes = [...new Set(legs.map(([, , strike]) => strike))].sort(
    (a, b) => a - b,
  );
  const points = [...new Set([0, ...strikes])];
  const values = points.map((spot) => payoffAt(legs, spot));
  const upsideSlope = legs.reduce(
    (total, [quantity, type]) =>
      total + (type === "C" || type === "S" ? quantity : 0),
    0,
  );
  const maxProfit = upsideSlope > 0 ? "Unlimited" : Math.max(...values);
  const maxLoss = upsideSlope < 0 ? "Unlimited" : Math.min(...values);
  const breakevens = [];

  for (let index = 0; index < points.length - 1; index += 1) {
    const left = points[index];
    const right = points[index + 1];
    const leftValue = values[index];
    const rightValue = values[index + 1];

    if (leftValue === 0) breakevens.push(left);
    if (leftValue * rightValue < 0) {
      breakevens.push(
        left + ((0 - leftValue) * (right - left)) / (rightValue - leftValue),
      );
    }
  }
  if (values.at(-1) === 0) breakevens.push(points.at(-1));

  return {
    netPremium: legs.reduce(
      (total, [quantity, type, strike, premium]) =>
        total - quantity * (type === "S" ? strike : premium),
      0,
    ),
    maxProfit:
      maxProfit === "Unlimited" ? maxProfit : Number(maxProfit.toFixed(2)),
    maxLoss: maxLoss === "Unlimited" ? maxLoss : Number(maxLoss.toFixed(2)),
    breakevens: [
      ...new Set(breakevens.map((value) => Number(value.toFixed(2)))),
    ],
  };
}

function getWorkedExample(strategy) {
  if (strategy.calendar) {
    return [
      {
        spot: 90,
        explanation: "Later call worth 0.50; near call expires worthless.",
        pnl: -1.5,
      },
      {
        spot: 100,
        explanation:
          "Later call assumed worth 5.00; near call expires worthless.",
        pnl: 3,
      },
      {
        spot: 110,
        explanation:
          "Later call assumed worth 11.00; near call payoff is 10.00.",
        pnl: -1,
      },
    ];
  }

  const strikes = strategy.legs.map(([, , strike]) => strike);
  const low = Math.max(0, Math.min(...strikes) - 10);
  const high = Math.max(...strikes) + 10;
  const spots = [...new Set([low, 100, high])].sort((a, b) => a - b);

  return spots.map((spot) => ({
    spot,
    explanation: "Option intrinsic value at expiry, less/plus entry premiums.",
    pnl: payoffAt(strategy.legs, spot),
  }));
}

function formatNumber(value, digits = 2) {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function formatSigned(value) {
  return `${value > 0 ? "+" : ""}${formatNumber(value)}`;
}

function PayoffChart({ strategy }) {
  const chartId = useId().replace(/:/g, "");
  const { legs, name: label, calendar } = strategy;
  const low = 70;
  const high = 130;
  const width = 480;
  const height = 250;
  const left = 42;
  const right = 12;
  const top = 16;
  const bottom = 30;
  const spots = Array.from({ length: 61 }, (_, index) => low + index);
  const values = spots.map((spot) =>
    calendar
      ? Math.max(-2, 3 - Math.abs(spot - 100) * 0.25)
      : payoffAt(legs, spot),
  );
  const minValue = Math.min(0, ...values);
  const maxValue = Math.max(0, ...values);
  const padding = (maxValue - minValue) * 0.12 || 1;
  const yMin = minValue - padding;
  const yMax = maxValue + padding;
  const x = (spot) =>
    left + ((spot - low) / (high - low)) * (width - left - right);
  const y = (value) =>
    top + ((yMax - value) / (yMax - yMin)) * (height - top - bottom);
  const zeroY = y(0);
  const linePath = spots
    .map(
      (spot, index) =>
        `${index === 0 ? "M" : "L"}${x(spot).toFixed(1)},${y(values[index]).toFixed(1)}`,
    )
    .join("");
  const areaPath = `${linePath}L${x(high)},${zeroY}L${x(low)},${zeroY}Z`;
  const upperClipId = `payoff-upper-${chartId}`;
  const lowerClipId = `payoff-lower-${chartId}`;
  const ticks = [70, 80, 90, 100, 110, 120, 130];

  return (
    <svg
      className="w-100 d-block rounded-2 border"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`${label} ${
        calendar
          ? "conceptual near-expiry payoff illustration"
          : "illustrative expiry payoff chart"
      }, spot normalized to 100`}
    >
      <defs>
        <clipPath id={upperClipId}>
          <rect x="0" y="0" width={width} height={zeroY} />
        </clipPath>
        <clipPath id={lowerClipId}>
          <rect x="0" y={zeroY} width={width} height={height - zeroY} />
        </clipPath>
      </defs>
      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={x(tick)}
            x2={x(tick)}
            y1={top}
            y2={height - bottom}
            stroke="var(--bs-border-color)"
          />
          <text
            x={x(tick)}
            y={height - 10}
            fontSize="11"
            textAnchor="middle"
            fill="var(--bs-secondary-color)"
          >
            {tick}
          </text>
        </g>
      ))}
      <path
        d={areaPath}
        fill="#198754"
        fillOpacity=".22"
        clipPath={`url(#${upperClipId})`}
      />
      <path
        d={areaPath}
        fill="#dc3545"
        fillOpacity=".18"
        clipPath={`url(#${lowerClipId})`}
      />
      <line
        x1={left}
        x2={width - right}
        y1={zeroY}
        y2={zeroY}
        stroke="var(--bs-emphasis-color)"
        strokeOpacity=".6"
      />
      <line
        x1={x(100)}
        x2={x(100)}
        y1={top}
        y2={height - bottom}
        stroke="var(--bs-secondary-color)"
        strokeDasharray="4 3"
      />
      <path d={linePath} fill="none" stroke="var(--bs-primary-text-emphasis)" strokeWidth="2.5" />
      <text
        x={left - 6}
        y={zeroY + 4}
        fontSize="11"
        textAnchor="end"
        fill="var(--bs-body-color)"
      >
        0
      </text>
      <text
        x={width - right}
        y={top + 10}
        fontSize="10"
        textAnchor="end"
        fill="var(--bs-secondary-color)"
      >
        {calendar ? "Conceptual, not to scale" : "P/L at expiry · spot = 100"}
      </text>
    </svg>
  );
}

function StrategyDetails({ strategy, onClose }) {
  const closeButtonRef = useRef(null);
  const category = categories.find((item) => item.key === strategy.category);
  const stats = getStrategyStats(strategy);
  const workedExample = getWorkedExample(strategy);

  useEffect(() => {
    closeButtonRef.current?.focus();
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  const money = (value) =>
    value === "Unlimited"
      ? value
      : `${value > 0 ? "+" : ""}${formatNumber(value)}`;

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-2 p-md-4"
      style={{ zIndex: 1300, background: "rgba(0,0,0,.55)" }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="bg-body rounded-3 shadow-lg w-100 overflow-auto"
        style={{ maxWidth: 920, maxHeight: "min(90vh, 1000px)" }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="strategy-dialog-title"
      >
        <header className="d-flex align-items-center justify-content-between gap-3 border-bottom p-3">
          <div>
            <h2 id="strategy-dialog-title" className="h5 mb-2">
              {strategy.name}
            </h2>
            <span className={`badge ${category.badge}`}>
              {category.title.replace(" Strategies", "")}
            </span>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="btn-close"
            aria-label="Close strategy details"
            onClick={onClose}
          />
        </header>
        <div className="p-3">
          <PayoffChart strategy={strategy} />
          <div className="row g-2 my-2 text-center">
            {[
              {
                label: strategy.legs.some(([, type]) => type === "S")
                  ? "Net entry cash"
                  : "Net premium",
                value: stats
                  ? stats.netPremium > 0
                    ? `Credit ${formatNumber(stats.netPremium)}`
                    : stats.netPremium < 0
                      ? `Debit ${formatNumber(-stats.netPremium)}`
                      : "No net premium"
                  : "Debit 2.00",
              },
              {
                label: "Max profit",
                value: stats ? money(stats.maxProfit) : "Depends on IV",
              },
              {
                label: "Max loss",
                value: stats ? money(stats.maxLoss) : "Net debit",
              },
              {
                label: "Breakeven",
                value: stats
                  ? stats.breakevens.length
                    ? stats.breakevens
                        .map((value) => formatNumber(value))
                        .join(" / ")
                    : "—"
                  : "Depends on expiry/IV",
              },
            ].map((item) => (
              <div className="col-6 col-md-3" key={item.label}>
                <div className="rounded-2 bg-body-tertiary p-2 h-100">
                  <small className="d-block text-secondary">{item.label}</small>
                  <strong>{item.value}</strong>
                </div>
              </div>
            ))}
          </div>

          <h3 className="h6 fw-bold mt-4">Legs (normalised, spot = 100)</h3>
          <div className="table-responsive">
            <table className="table table-sm table-bordered align-middle">
              <thead className="table-light">
                <tr>
                  <th>Action</th>
                  <th>Type</th>
                  <th>Strike</th>
                  <th>Illustrative premium</th>
                  <th>Cash flow</th>
                  <th>Expiry</th>
                </tr>
              </thead>
              <tbody>
                {strategy.legs.map(
                  ([quantity, type, strike, premium], index) => (
                    <tr key={`${type}-${strike}-${index}`}>
                      <td
                        className={`fw-semibold ${
                          quantity > 0 ? "text-success" : "text-danger"
                        }`}
                      >
                        {quantity > 0 ? "Buy" : "Sell"}
                        {Math.abs(quantity) > 1
                          ? ` ×${Math.abs(quantity)}`
                          : ""}
                      </td>
                      <td>
                        {type === "C"
                          ? "Call"
                          : type === "P"
                            ? "Put"
                            : "Underlying"}
                      </td>
                      <td>{strike}</td>
                      <td>{type === "S" ? "—" : formatNumber(premium)}</td>
                      <td>
                        {quantity > 0 ? "Pay " : "Receive "}
                        {formatNumber(
                          Math.abs(
                            quantity * (type === "S" ? strike : premium),
                          ),
                        )}
                      </td>
                      <td>
                        {strategy.calendar
                          ? strategy.legs[index][4]
                          : "Same expiry"}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
          <div className="alert alert-info small py-2">
            Example is normalised to spot 100. Premiums are illustrative points,
            not live option prices. Calendar chart is conceptual and not to
            scale; its payoff depends on remaining time and implied volatility.
            Actual contract premiums, lot sizes, margin, taxes and charges vary.
          </div>
          <section className="mt-4" aria-labelledby="worked-example-title">
            <h3 id="worked-example-title" className="h6 fw-bold">
              Worked example: what could happen?
            </h3>
            <p className="small text-secondary mb-2">
              Start with the sample legs above. If the underlying finishes at
              each price below, this is the illustrative result per normalized
              unit, before costs.
            </p>
            <div className="table-responsive">
              <table className="table table-sm table-bordered align-middle">
                <thead className="table-light">
                  <tr>
                    <th>
                      {strategy.calendar
                        ? "Underlying at near expiry"
                        : "Underlying at expiry"}
                    </th>
                    <th>What happens</th>
                    <th>Estimated P/L per unit</th>
                  </tr>
                </thead>
                <tbody>
                  {workedExample.map((example) => (
                    <tr key={example.spot}>
                      <td>{formatNumber(example.spot, 0)}</td>
                      <td>{example.explanation}</td>
                      <td
                        className={
                          example.pnl > 0
                            ? "text-success fw-semibold"
                            : example.pnl < 0
                              ? "text-danger fw-semibold"
                              : "fw-semibold"
                        }
                      >
                        {formatSigned(example.pnl)} points
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {strategy.calendar ? (
              <p className="small text-secondary">
                Calendar example assumes the later-expiry call can be sold for
                the stated value at the near expiry. That value is hypothetical;
                it changes with time and implied volatility, so the table is not
                a forecast.
              </p>
            ) : null}
          </section>
          <section className="rounded-3 bg-body-tertiary p-3 mt-3">
            <h3 className="h6 fw-bold">How to adapt this to a real trade</h3>
            <ol className="small mb-0">
              <li>
                Choose the underlying and expiry that match your time horizon.
              </li>
              <li>
                Use the option chain to select strikes and note each live bid /
                ask premium; do not reuse the sample premiums.
              </li>
              <li>
                Enter every buy and sell leg with its quantity, option type,
                strike, and expiry. Calendar legs must have different expiries.
              </li>
              <li>
                Recalculate the net debit or credit, break-even and payoff at
                several underlying prices. Multiply option points by the
                exchange lot size for rupee amounts; include the stock quantity
                separately for stock legs.
              </li>
              <li>
                Check broker margin, charges, liquidity and your maximum
                acceptable loss before placing any order.
              </li>
            </ol>
          </section>
          <div className="mt-3">
            <h3 className="h6 fw-bold">Market view</h3>
            <p>{strategy.view}</p>
            <h3 className="h6 fw-bold">How to build it</h3>
            <p>{strategy.build}</p>
            <h3 className="h6 fw-bold">When to study it</h3>
            <p>{strategy.when}</p>
            <h3 className="h6 fw-bold">Risks</h3>
            <p>{strategy.risk}</p>
            <h3 className="h6 fw-bold">Practical notes</h3>
            <p className="mb-0">{strategy.notes}</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function OptionStrategiesExplorer() {
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const visibleCategories =
    activeFilter === "all"
      ? categories
      : categories.filter((category) => category.key === activeFilter);

  return (
    <>
      {/* Title and description live in the page's dark header band
          (app/(public)/option-strategies/page.jsx) */}
      {/* Same underline tabs as the screener / market-today pages */}
      <nav
        className="nav d-flex flex-nowrap gap-3 gap-md-4 border-bottom w-100 overflow-x-auto mb-4"
        role="tablist"
        aria-label="Filter strategies"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {[{ key: "all", label: "All" }, ...categories.map((category) => ({
          key: category.key,
          label: category.key[0].toUpperCase() + category.key.slice(1),
        }))].map((tab) => {
          const isActive = activeFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveFilter(tab.key)}
              className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 border-top-0 border-start-0 border-end-0 px-0 py-2 fs-6 bg-transparent ${
                isActive
                  ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
                  : "text-body-emphasis fw-normal"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {visibleCategories.map((category) => {
        const categoryStrategies = strategies
          .filter((strategy) => strategy.category === category.key)
          .sort(
            (a, b) =>
              strategyOrder.indexOf(a.name) - strategyOrder.indexOf(b.name),
          );
        return (
          <section className="mb-5" key={category.key}>
            <h2 className="h4 mb-3">{category.title}</h2>
            <div className="row g-3">
              {categoryStrategies.map((strategy) => (
                <div className="col-sm-6 col-lg-4" key={strategy.name}>
                  <button
                    type="button"
                    className="card h-100 w-100 text-start shadow-sm"
                    aria-label={`View ${strategy.name} payoff chart and details`}
                    onClick={() => setSelectedStrategy(strategy)}
                    style={{
                      cursor: "pointer",
                      border: 0,
                      borderTop: `4px solid ${
                        category.key === "bullish"
                          ? "#198754"
                          : category.key === "bearish"
                            ? "#dc3545"
                            : "#0d6efd"
                      }`,
                    }}
                  >
                    <span className="card-body d-block">
                      <span className="h6 d-block mb-2">{strategy.name}</span>
                      <PayoffChart strategy={strategy} />
                      <span className="small text-secondary d-block mt-2">
                        {strategy.view}
                      </span>
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <footer className="py-4 small text-secondary">
        Educational content only, not investment advice. Most charts show expiry
        payoff per normalized unit with spot = 100 and illustrative premiums;
        the calendar-spread chart is a conceptual illustration. Real premiums,
        lot sizes, margins, taxes and charges differ. Options can involve
        substantial risk.
      </footer>

      {selectedStrategy ? (
        <StrategyDetails
          strategy={selectedStrategy}
          onClose={() => setSelectedStrategy(null)}
        />
      ) : null}
    </>
  );
}
