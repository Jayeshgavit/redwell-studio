import type { Metadata } from "next";
import { getSiteOrigin } from "@/lib/public-site";
import "./globals.css";

const siteOrigin = getSiteOrigin();

export const metadata: Metadata = {
  title: "Redwell Studio",
  description: "Make collages, Instagram carousels and profile grids privately in your browser.",
  ...(siteOrigin ? { metadataBase: new URL(siteOrigin) } : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
