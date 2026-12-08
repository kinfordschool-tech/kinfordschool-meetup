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
          background:
            "linear-gradient(135deg, #2C1810 0%, #4A2C1D 60%, #6B4E3D 100%)",
          color: "#FAF6F0",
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
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
              <rect
                x="2"
                y="2"
                width="60"
                height="60"
                rx="16"
                fill="#1D0F0A"
                stroke="#B7834F"
                strokeWidth="2"
              />
              <path
                d="M24 27C23.4 23.2 24.4 18.8 24 14.5M24.2 21.4C26.2 19.6 28.1 17.6 29.4 15.6M24.4 21.2C26.4 22.8 28.2 24.6 29.2 26.5"
                stroke="#FAF6F0"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M36 27C34.8 24.4 37.2 21.6 35.8 18.8C34.9 17 35.4 15.4 36.6 14.2"
                stroke="#FAF6F0"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M17.5 31.5H42.5V37.5C42.5 44.1 37.1 48.5 30 48.5C22.9 48.5 17.5 44.1 17.5 37.5V31.5Z"
                fill="#E8B040"
              />
              <path
                d="M42.5 34.2H45.2C47.8 34.2 49.4 35.9 49.4 38.4C49.4 40.9 47.8 42.6 45.2 42.6H41.6"
                stroke="#E8B040"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M14 51.5H46"
                stroke="#FAF6F0"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <div
              style={{
                display: "flex",
                background: "rgba(254, 243, 199, 0.14)",
                border: "1px solid rgba(254, 243, 199, 0.3)",
                padding: "10px 20px",
                borderRadius: "999px",
                fontSize: "22px",
                color: "#FEF3C7",
              }}
            >
              {EVENT_CONFIG.ORGANISER_BYLINE}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              background: "#D97706",
              color: "#FFFFFF",
              padding: "10px 22px",
              borderRadius: "999px",
              fontSize: "22px",
              fontWeight: 700,
            }}
          >
            {EVENT_CONFIG.MAX_SEATS} Seats Only
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "74px",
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
              fontSize: "28px",
              lineHeight: 1.4,
              color: "#E6DACB",
              maxWidth: "900px",
            }}
          >
            30 people. One Sunday morning. Good coffee and real conversation.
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
            color: "#FEF3C7",
          }}
        >
          <div style={{ display: "flex", gap: "32px" }}>
            <span>{EVENT_CONFIG.DATE}</span>
            <span>Calicut, Kerala</span>
          </div>
          <div style={{ display: "flex", fontWeight: 700, fontSize: "28px" }}>
            ₹{price} / seat
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
