import { Stats } from "./stats";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource/caveat/latin-600.css";
import "./welcome.css";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import type { Metadata } from "next";
import { site } from "../config/site";
const title = "KattKoll – Förstå din katt med AI & Feline Grimace Scale";
const description =
  "Analysera din katts ansiktsuttryck och jamanden med AI. Baserad på principerna i Feline Grimace Scale. Logga vikt, beteende och bygg en egen kattordbok – helt gratis.";
export const metadata: Metadata = {
  metadataBase: site,
  title,
  description,
  alternates: { canonical: site.href },
  openGraph: {
    title,
    description,
    locale: "sv_SE",
    type: "website",
    siteName: "KattKoll",
    url: site.href,
    images: [
      {
        url: "/svea.webp",
        width: 1254,
        height: 1254,
        alt: "KattKolls katt Svea",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/svea.webp"],
  },
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "KattKoll" },
  icons: { apple: "/192.png", icon: "/192.png" },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1B4332",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv">
      <body>
        {children}
        {process.env.KATTKOLL_STATS === "true" && <Stats />}
      </body>
    </html>
  );
}
