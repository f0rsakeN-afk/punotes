import { ImageResponse } from "next/og";

export const runtime = "nodejs";

export const alt = "PuNotes - Purbanchal University Notes & Resources";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        backgroundColor: "#fbfaf7",
        color: "#1f1c18",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingBottom: "28px",
          borderBottom: "1px solid #e4dfd6",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            fontSize: 30,
            fontWeight: 600,
            letterSpacing: "-0.02em",
          }}
        >
          Pu<span style={{ color: "#b4532a" }}>Notes</span>
        </div>
        <div
          style={{
            fontSize: 16,
            fontWeight: 600,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: "#6b655d",
          }}
        >
          Purbanchal University
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        <div
          style={{
            fontSize: 16,
            fontWeight: 600,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: "#b4532a",
          }}
        >
          Study resources
        </div>
        <div
          style={{
            fontSize: 76,
            fontWeight: 600,
            lineHeight: 1.02,
            letterSpacing: "-0.035em",
            maxWidth: "900px",
          }}
        >
          Notes, syllabus, and past questions for every semester.
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          paddingTop: "28px",
          borderTop: "1px solid #e4dfd6",
          fontSize: 20,
          color: "#6b655d",
        }}
      >
        <span>Browse notes</span>
        <span style={{ color: "#b4532a" }}>·</span>
        <span>Check syllabus</span>
        <span style={{ color: "#b4532a" }}>·</span>
        <span>Practice PYQs</span>
      </div>
    </div>,
    {
      ...size,
    }
  );
}
