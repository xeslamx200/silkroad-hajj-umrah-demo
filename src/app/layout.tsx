import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Silk Road | سيلك رود للحج والعمرة",
    template: "%s | Silk Road",
  },
  description:
    "Silk Road Hajj & Umrah — منصة متكاملة لحجز وإدارة رحلات الحج والعمرة (نسخة عرض تجريبية).",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#04113d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${plex.variable} h-full`} suppressHydrationWarning>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
