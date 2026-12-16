import { ImageResponse } from "next/og";
import { getAllWaves } from "@/lib/waves";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * The share card. Satori (behind ImageResponse) only lays out elements that
 * declare their display mode, so every container below is an explicit flex box.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = url.searchParams.get("wave");
  const waves = await getAllWaves();
  const wave = waves.find((item) => item.slug === slug) ?? waves[0];

  const subject = wave?.subject ?? "TwoStrangers";
  const twists = wave ? wave.apps.filter((app) => app.badge !== "straight-copy").length : 0;
  const copies = wave ? wave.apps.filter((app) => app.badge === "straight-copy").length : 0;
  const views = wave?.original.views ? `${Math.round(wave.original.views / 1_000_000)}M views` : "viral";
  const number = String(wave?.number ?? 1).padStart(2, "0");
  const chips = ["1 Original", `${twists} Cool Twists`, `${copies} Straight Copies`, views];

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "1200px",
          height: "630px",
          background: "#FAF9F6",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ display: "flex", width: "26px", height: "26px", borderRadius: "9px", background: "#141413" }} />
            <div style={{ display: "flex", fontSize: "24px", fontWeight: 800, letterSpacing: "-1px", color: "#141413" }}>
              {site.name}
            </div>
          </div>
          <div style={{ display: "flex", fontSize: "16px", color: "#6E6C65", letterSpacing: "2px" }}>WAVE {number}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: "26px", color: "#6E6C65", marginBottom: "14px" }}>
            {subject} went viral.
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "76px",
              fontWeight: 800,
              letterSpacing: "-3.5px",
              lineHeight: 1.02,
              color: "#141413",
              maxWidth: "980px",
            }}
          >
            One app goes viral. {twists + copies} copies appeared overnight.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "10px" }}>
            {chips.map((label) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  padding: "9px 16px",
                  borderRadius: "999px",
                  background: "#FFFFFF",
                  border: "1px solid rgba(0,0,0,0.08)",
                  fontSize: "17px",
                  color: "#3D3C37",
                  fontWeight: 600,
                }}
              >
                {label}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: "17px", color: "#6E6C65" }}>
            {site.credit.label} {site.credit.handle}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
