import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#2C1810",
          borderRadius: "40px",
        }}
      >
        <svg width="136" height="136" viewBox="0 0 64 64" fill="none">
          <defs>
            <linearGradient
              id="cupGrad"
              x1="16"
              y1="32"
              x2="46"
              y2="48"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#B7834F" />
              <stop offset="100%" stopColor="#E8B040" />
            </linearGradient>
          </defs>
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
            strokeOpacity="0.85"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M17.5 31.5H42.5V37.5C42.5 44.1 37.1 48.5 30 48.5C22.9 48.5 17.5 44.1 17.5 37.5V31.5Z"
            fill="url(#cupGrad)"
          />
          <path
            d="M42.5 34.2H45.2C47.8 34.2 49.4 35.9 49.4 38.4C49.4 40.9 47.8 42.6 45.2 42.6H41.6"
            stroke="#E8B040"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M14 51.5H46"
            stroke="#FAF6F0"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
