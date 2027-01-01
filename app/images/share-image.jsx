import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export async function createShareImage({ title, subtitle }) {
  // ImageResponse renders without a browser, so supply the local wordmark inline.
  const svg = await readFile(
    path.join(process.cwd(), "public/images/EquityPandit.svg"),
    "utf8",
  );
  const logo = Buffer.from(svg.replace("currentColor", "white")).toString("base64");

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: "100%",
        height: "100%",
        backgroundImage: "linear-gradient(152deg, #073578, #001e50)",
        borderBottom: "30px solid #0f7b6c",
        color: "white",
      }}
    >
      <img
        src={`data:image/svg+xml;base64,${logo}`}
        alt="EquityPandit"
        width={560}
        height={93}
        style={{ marginTop: 139 }}
      />
      <div
        style={{
          marginTop: 118,
          fontSize: 48,
          lineHeight: 1.25,
          letterSpacing: 1.4,
          WebkitTextStroke: "2.6px white",
        }}
      >
        {title}
      </div>
      <div style={{ marginTop: 22, fontSize: 28, color: "#b6c1cf" }}>
        {subtitle}
      </div>
    </div>,
    { width: 1200, height: 630, headers: { "Cache-Control": "private, no-store" } },
  );
}
