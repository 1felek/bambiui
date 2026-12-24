import localFont from "next/font/local";

/** Geist ships with the repository (OFL); the site makes no font requests. */
export const geist = localFont({
  src: [
    { path: "./Geist-Regular.ttf", weight: "400", style: "normal" },
    { path: "./Geist-SemiBold.ttf", weight: "600", style: "normal" },
  ],
  variable: "--font-geist",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});
