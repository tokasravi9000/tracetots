import { ImageResponse } from "next/og";
import { OG_SIZE, Ruling, ogFonts } from "@/lib/og";

export const alt = "TraceTots: free printable worksheets for ages 3 to 6";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#f6f8fb",
        position: "relative",
        fontFamily: "Andika",
        padding: "70px 90px",
      }}
    >
      <div style={{ position: "absolute", left: 70, top: 0, bottom: 0, width: 4, background: "#d93b30" }} />
      <div style={{ fontSize: 44, fontWeight: 700, color: "#1f4fd1", display: "flex" }}>TraceTots</div>
      <div style={{ position: "relative", display: "flex", marginTop: 80, height: 100 }}>
        <Ruling top={20} height={66} />
        <div style={{ fontSize: 86, fontWeight: 700, color: "#1d2939", lineHeight: 1, whiteSpace: "nowrap" }}>
          Printable worksheets
        </div>
      </div>
      <div style={{ fontSize: 64, fontWeight: 700, color: "#1d2939", display: "flex", marginTop: 24 }}>
        for ages&nbsp;<span style={{ background: "#ffd84d", padding: "0 10px" }}>3 to 6</span>
      </div>
      <div style={{ fontSize: 34, color: "#5b6675", marginTop: 34, display: "flex" }}>
        Tracing · Colouring · Counting · Name sheets
      </div>
    </div>,
    { ...size, fonts: await ogFonts() },
  );
}
