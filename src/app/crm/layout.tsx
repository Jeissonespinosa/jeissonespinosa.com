import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import "../globals.css";

const generalSans = localFont({
  src: [
    { path: "../../../public/fonts/GeneralSans-400.woff2", weight: "400" },
    { path: "../../../public/fonts/GeneralSans-500.woff2", weight: "500" },
    { path: "../../../public/fonts/GeneralSans-600.woff2", weight: "600" },
  ],
  variable: "--font-general-sans",
  display: "swap",
});

const clashDisplay = localFont({
  src: [
    { path: "../../../public/fonts/ClashDisplay-500.woff2", weight: "500" },
    { path: "../../../public/fonts/ClashDisplay-600.woff2", weight: "600" },
  ],
  variable: "--font-clash-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Dashboard" },
  robots: { index: false, follow: false },
};

/** Layout raíz del CRM: independiente del sitio público (sin animaciones, cursor ni idiomas). */
export default function CrmRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${generalSans.variable} ${clashDisplay.variable} h-full antialiased`}>
      <body className="crm min-h-full">{children}</body>
    </html>
  );
}
