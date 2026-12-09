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
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#A02038",
          borderRadius: "40px",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
          border: "4px solid #E8B040",
        }}
      >
        <span style={{ fontSize: "76px", fontWeight: 800, lineHeight: 1 }}>
          FR
        </span>
        <span
          style={{
            marginTop: "6px",
            width: "56px",
            height: "5px",
            borderRadius: "999px",
            background: "#E8B040",
          }}
        />
      </div>
    ),
    { ...size }
  );
}
