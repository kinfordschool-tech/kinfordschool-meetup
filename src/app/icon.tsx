import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#A02038",
          borderRadius: "8px",
          color: "#FFFFFF",
          fontSize: "15px",
          fontWeight: 800,
          fontFamily: "sans-serif",
          border: "1.5px solid #E8B040",
        }}
      >
        FR
      </div>
    ),
    { ...size }
  );
}
