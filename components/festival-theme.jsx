"use client";

import { useEffect, useState } from "react";
import "./festival-theme.css";

// Festival windows use India time so every visitor sees the same site-wide theme.
const festivalSchedule = [
  {
    id: "new-year",
    start: "12-31",
    end: "01-01",
    label: "Happy New Year",
    message: "Wishing you a bright year ahead",
    symbol: "✦",
  },
];

function getFestival(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  const current = `${month}-${day}`;

  return festivalSchedule.find(({ start, end }) =>
    start <= end
      ? current >= start && current <= end
      : current >= start || current <= end,
  );
}

export function FestivalTheme() {
  const [festival, setFestival] = useState(null);
  const [showBurst, setShowBurst] = useState(false);

  useEffect(() => {
    const updateFestival = () => setFestival(getFestival());
    updateFestival();
    const timer = window.setInterval(updateFestival, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!festival) return;
    setShowBurst(true);
    const timer = window.setTimeout(() => setShowBurst(false), 2600);
    return () => window.clearTimeout(timer);
  }, [festival]);

  if (!festival) return null;

  return (
    <div className={`festival-theme festival-theme--${festival.id}`}>
      <span className="festival-theme__glow" />
      <span className="festival-theme__firework festival-theme__firework--one">
        {Array.from({ length: 12 }, (_, index) => (
          <i key={index} style={{ "--ray": index }} />
        ))}
      </span>
      <span className="festival-theme__firework festival-theme__firework--two">
        {Array.from({ length: 10 }, (_, index) => (
          <i key={index} style={{ "--ray": index }} />
        ))}
      </span>
      <span className="festival-theme__firework festival-theme__firework--three">
        {Array.from({ length: 8 }, (_, index) => (
          <i key={index} style={{ "--ray": index }} />
        ))}
      </span>
      <span className="festival-theme__sr-only" role="status">
        {festival.label}! {festival.message}.
      </span>
      {showBurst ? (
        <span className="festival-theme__entry-burst" aria-hidden="true" />
      ) : null}
    </div>
  );
}

export function FestivalPageLights() {
  const [active, setActive] = useState(false);
  const lights = [
    [3.5, "#477dff"],
    [10.7, "#35c8ff"],
    [17.9, "#35e8a1"],
    [25, "#bd76ff"],
    [32.1, "#ffc447"],
    [39.3, "#35c8ff"],
    [46.4, "#35e8a1"],
    [53.6, "#ff5366"],
    [60.7, "#ffc447"],
    [67.9, "#bd76ff"],
    [75, "#35e8a1"],
    [82.1, "#35c8ff"],
    [89.3, "#477dff"],
    [96.5, "#ff5366"],
  ];

  useEffect(() => {
    const update = () => setActive(Boolean(getFestival()));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  if (!active) return null;

  return (
    <div className="festival-page-lights" aria-hidden="true">
      {[
        { edge: "top", reverse: false },
        { edge: "right", reverse: true },
        { edge: "bottom", reverse: true },
        { edge: "left", reverse: false },
      ].map(({ edge, reverse }) => (
        <div
          className={`festival-page-lights__strand festival-page-lights__strand--${edge}`}
          key={edge}
        >
          <span className="festival-page-lights__wire" />
          {lights.map(([position, color], index) => (
            <i
              className="festival-page-lights__bulb"
              key={index}
              style={{
                "--light-position": `${reverse ? 100 - position : position}%`,
                "--light-color": color,
                "--light-delay": `${index * -0.22}s`,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
