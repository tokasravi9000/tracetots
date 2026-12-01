import { ImageResponse } from "next/og";
import { OG_SIZE, ogFonts } from "@/lib/og";
import { getWorksheetBySlug } from "@/lib/worksheets/queries";
import { storage } from "@/lib/storage";

export const alt = "A free printable worksheet from TraceTots";
export const size = OG_SIZE;
export const contentType = "image/png";

const TINTS: Record<string, string> = { tracing: "#e8effd", colouring: "#fff0e0", counting: "#e3f5ea" };

/** Sheet title + age + the real (watermarked) preview, cropped to the top of the page. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sheet = await getWorksheetBySlug(slug);
  const preview = sheet ? await storage.get(sheet.previewKey) : null;
  const src =
    preview && sheet?.previewKey.endsWith(".png")
      ? `data:image/png;base64,${Buffer.from(preview).toString("base64")}`
      : null;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: TINTS[sheet?.tint ?? "tracing"] ?? "#e8effd",
        fontFamily: "Andika",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          width: 640,
          padding: "60px 50px 60px 80px",
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", left: 50, top: 0, bottom: 0, width: 4, background: "#d93b30" }} />
        <div style={{ fontSize: 34, fontWeight: 700, color: "#1f4fd1", display: "flex" }}>TraceTots</div>
        <div
          style={{
            fontSize: sheet && sheet.title.length > 28 ? 58 : 70,
            fontWeight: 700,
            color: "#1d2939",
            lineHeight: 1.1,
            marginTop: 30,
            display: "flex",
          }}
        >
          {sheet?.title ?? "Printable worksheet"}
        </div>
        <div style={{ fontSize: 32, color: "#5b6675", marginTop: 26, display: "flex" }}>
          {sheet ? `${sheet.categoryName} · ${sheet.ageLabel}` : "Ages 3 to 6"}
        </div>
        <div style={{ fontSize: 28, color: "#1d2939", marginTop: 26, display: "flex" }}>
          Free PDF · A4 and US Letter
        </div>
      </div>
      <div style={{ display: "flex", flex: 1, overflow: "hidden", paddingTop: 50, paddingRight: 50 }}>
        {src ? (
          <img
            src={src}
            width={500}
            height={707}
            style={{ border: "2px solid #dce3ec", boxShadow: "6px 6px 0 #dce3ec", background: "#fff" }}
            alt=""
          />
        ) : null}
      </div>
    </div>,
    { ...size, fonts: await ogFonts() },
  );
}
