import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MockFrame Studio — Beautiful Device Mockups",
  description: "Create stunning device mockups. Place your screenshots in MacBook, iPhone, browser frames with custom backgrounds and shadows.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
