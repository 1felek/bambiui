import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { brandColor, brandSvgDataUri } from "./brand";

/*
 * Build-time renderers for the app icons and social images. Every raster asset
 * is drawn from the same logo artwork in brand.ts, so they stay in sync with
 * the header mark and app/icon.svg.
 */

const surface = "#fffaf6";
const ink = "#29292d";
const inkMuted = "#77776f";

/** Square app icon: the mark centered on an opaque surface. */
export function appIconResponse(
  size: number,
  { safeZone = false }: { safeZone?: boolean } = {},
) {
  // Maskable icons may be cropped to a circle, so keep the mark inside 60%.
  const markSize = Math.round(size * (safeZone ? 0.56 : 0.72));
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          background: surface,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain img. */}
        <img src={brandSvgDataUri()} width={markSize} height={markSize} alt="" />
      </div>
    ),
    { width: size, height: size },
  );
}

async function font(file: string) {
  return readFile(join(process.cwd(), "app/studio/fonts", file));
}

const swatches = [brandColor, "#326343", "#795017", "#b42323", "#315582"];
const foundations = ["Color", "Spacing", "Shape", "Typography"];

export const socialImageSize = { width: 1200, height: 630 };
export const socialImageAlt =
  "bambiui — design foundations for headless UI. Native adapters for Base UI and Radix Primitives are planned.";

/** 1200 × 630 Open Graph / Twitter card. */
export async function socialImageResponse() {
  const [regular, semibold] = await Promise.all([
    font("Geist-Regular.ttf"),
    font("Geist-SemiBold.ttf"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          padding: "72px 80px",
          background: surface,
          backgroundImage: "radial-gradient(#eadfd6 1.4px, transparent 1.4px)",
          backgroundSize: "28px 28px",
          fontFamily: "Geist",
          color: ink,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain img. */}
            <img src={brandSvgDataUri()} width={64} height={64} alt="" />
            <div style={{ display: "flex", fontSize: 44, fontWeight: 600, letterSpacing: -1.5 }}>
              bambi<span style={{ color: "#a4a49b", fontWeight: 400 }}>ui</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              marginTop: 72,
              maxWidth: 620,
              fontSize: 64,
              fontWeight: 600,
              lineHeight: 1.08,
              letterSpacing: -2.5,
            }}
          >
            Design foundations for headless UI.
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 24,
              maxWidth: 560,
              fontSize: 26,
              lineHeight: 1.45,
              color: inkMuted,
            }}
          >
            Native adapters for Base UI and Radix Primitives are planned.
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: "auto" }}>
            {swatches.map((color) => (
              <div
                key={color}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 999,
                  background: color,
                  border: "3px solid #ffffff",
                  boxShadow: "0 0 0 1px #e9e9e5",
                }}
              />
            ))}
            <div style={{ display: "flex", marginLeft: 12, fontSize: 22, color: inkMuted }}>
              Foundations first
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignSelf: "center",
            width: 340,
            padding: "12px 28px",
            border: "1px solid #e9e9e5",
            borderRadius: 20,
            background: "#ffffff",
            boxShadow: "0 24px 60px #27272a14",
          }}
        >
          {foundations.map((name, index) => (
            <div key={name} style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "18px 0",
              fontSize: 28,
              borderTop: `1px solid ${index ? "#e9e9e5" : "transparent"}`,
            }}>
              <span style={{ fontSize: 19, color: inkMuted }}>0{index + 1}</span>
              {name}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...socialImageSize,
      fonts: [
        { name: "Geist", data: regular, weight: 400, style: "normal" },
        { name: "Geist", data: semibold, weight: 600, style: "normal" },
      ],
    },
  );
}
