import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Shift Countdown: how many shifts until you retire?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#003087",
          color: "white",
        }}
      >
        <div style={{ fontSize: 120, fontWeight: 700 }}>Shift Countdown</div>
        <div style={{ fontSize: 44, marginTop: 24 }}>
          How many shifts until you retire?
        </div>
        <div style={{ fontSize: 28, marginTop: 56, opacity: 0.8 }}>
          Unofficial. Not affiliated with the NHS.
        </div>
      </div>
    ),
    { ...size }
  );
}
