import { ImageResponse } from "next/og";
import { EVENT_CONFIG, getCurrentPrice } from "@/lib/config";

export const runtime = "edge";
export const alt = `${EVENT_CONFIG.EVENT_NAME} — ${EVENT_CONFIG.ORGANISER_BYLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const price = getCurrentPrice();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #2B1D14 0%, #5B1825 55%, #A02038 100%)",
          color: "#FAF6EF",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              background: "rgba(232, 176, 64, 0.16)",
              border: "1px solid rgba(232, 176, 64, 0.45)",
              padding: "10px 20px",
              borderRadius: "999px",
              fontSize: "22px",
              color: "#E8B040",
              fontWeight: 600,
            }}
          >
            {EVENT_CONFIG.ORGANISER_BYLINE}
          </div>
          <div
            style={{
              display: "flex",
              background: "#E8B040",
              color: "#2B1D14",
              padding: "10px 22px",
              borderRadius: "999px",
              fontSize: "22px",
              fontWeight: 800,
            }}
          >
            {EVENT_CONFIG.MAX_SEATS} Seats Only
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "76px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
              color: "#FFFFFF",
            }}
          >
            {EVENT_CONFIG.EVENT_NAME}
          </div>
          <div
            style={{
              fontSize: "30px",
              lineHeight: 1.4,
              color: "#EADFCB",
              maxWidth: "900px",
            }}
          >
            {EVENT_CONFIG.TAGLINE}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.18)",
            paddingTop: "28px",
            fontSize: "24px",
            color: "#FAF6EF",
          }}
        >
          <div style={{ display: "flex", gap: "32px" }}>
            <span>{EVENT_CONFIG.DATE}</span>
            <span>Calicut, Kerala</span>
          </div>
          <div
            style={{
              display: "flex",
              fontWeight: 700,
              fontSize: "28px",
              color: "#E8B040",
            }}
          >
            ₹{price} / seat
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
