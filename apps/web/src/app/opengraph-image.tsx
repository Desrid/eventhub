import { ImageResponse } from "next/og";
export const alt = "EventHub — conferences, workshops and meetups";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        background: "#f8f9f6",
        width: "100%",
        height: "100%",
        display: "flex",
        padding: 70,
        flexDirection: "column",
        justifyContent: "space-between",
        fontFamily: "sans-serif",
        color: "#20231f",
      }}
    >
      <div style={{ display: "flex", fontSize: 45, fontWeight: 700 }}>
        eventhub<span style={{ color: "#91bc35" }}>.</span>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 110,
          fontWeight: 700,
          lineHeight: 1.05,
          letterSpacing: -6,
          flexDirection: "column",
        }}
      >
        <span>Meet the people.</span>
        <span style={{ background: "#d2f76b", paddingRight: 20 }}>
          Build what’s next.
        </span>
      </div>
      <div style={{ display: "flex", fontSize: 26, color: "#696e65" }}>
        Conferences · Workshops · Meetups
      </div>
    </div>,
    size,
  );
}
