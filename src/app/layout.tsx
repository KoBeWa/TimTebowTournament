import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Navbar from "@/components/layout/Navbar";
import { THEME_SCRIPT } from "@/components/layout/theme";
import "./globals.css";

// Self-hosted (see fonts/README.md), so a build does not depend on Google Fonts
const anybody = localFont({
  src: "./fonts/anybody-latin-variable.woff2",
  weight: "100 900",
  // Its + − × are drawn very small: leave those three to Archivo, the next font in the stack
  declarations: [
    { prop: "font-stretch", value: "50% 150%" },
    { prop: "unicode-range", value: "U+0000-002A, U+002C-00D6, U+00D8-2211, U+2213-FFFF" },
  ],
  adjustFontFallback: false,
  variable: "--font-anybody",
  display: "swap",
});
const archivo = localFont({
  src: "./fonts/archivo-latin-variable.woff2",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Tim Tebow Tournament", template: "%s | Tim Tebow Tournament" },
  description: "Acht Manager, eine Liga, jede Woche seit 2015: Ergebnisse, Playoff-Chancen, Rekorde und die ganze Geschichte.",
};
export const viewport: Viewport = { themeColor: "#0021a5" };

// Pages read Supabase at build time; re-render them hourly so the weekly
// sync (records, standings, achievements) shows up without a redeploy.
export const revalidate = 3600;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The theme script sets data-theme before hydration
    <html lang="de" className={`${anybody.variable} ${archivo.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body>
        <Navbar />
        <main id="inhalt" className="mx-auto max-w-[84rem] px-4 py-7 sm:px-6 sm:py-10 lg:px-10">{children}</main>
        <footer className="mx-auto max-w-[84rem] px-4 pb-24 pt-10 text-sm text-muted sm:px-6 lg:px-10 lg:pb-10">
          Tim Tebow Tournament, acht Manager seit 2015
        </footer>
      </body>
    </html>
  );
}
