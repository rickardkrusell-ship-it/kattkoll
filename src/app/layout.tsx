import "@fontsource-variable/dm-sans";
import "./globals.css";
export const metadata = {
  title: "KattKoll",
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
      <body>{children}</body>
    </html>
  );
}
