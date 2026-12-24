import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { site } from "@/data/site";
import "./globals.css";

const display = localFont({ src: "../fonts/bricolage.woff2", variable: "--font-display", weight: "200 800", display: "swap" });
const body = localFont({ src: "../fonts/instrument-sans.woff2", variable: "--font-body", weight: "400 700", display: "swap" });
const mono = localFont({ src: "../fonts/spline-mono.woff2", variable: "--font-mono", weight: "300 700", display: "swap", preload: false });
const arabic = localFont({ src: "../fonts/kufi-arabic.woff2", variable: "--font-arabic", weight: "100 900", display: "swap", preload: false });

const home = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const title = "ADFA Saos · Saus tomat & sambal dari kebun sampai meja makan";
const description =
  "Ikuti perjalanan satu botol saus: dipetik di Lembang, dimasak di Cikarang, berlayar ke Jeddah, lalu dituang di meja rumah makan. Lengkap dengan 20 produk, stok harian, kalkulator muatan kontainer, dan pelacakan batch.";

export const metadata: Metadata = {
  metadataBase: new URL(home),
  title,
  description,
  applicationName: site.name,
  alternates: { canonical: "/" },
  robots: site.official ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: {
    type: "website",
    locale: "id_ID",
    alternateLocale: "en_US",
    siteName: site.name,
    title,
    description,
    url: "/",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Dua puluh produk ADFA Saos: saus tomat dan sambal dalam botol, jar, kaleng, dan pouch" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
};

export const viewport: Viewport = { themeColor: "#fff4e2", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${display.variable} ${body.variable} ${mono.variable} ${arabic.variable}`}>
      <body>{children}</body>
    </html>
  );
}
