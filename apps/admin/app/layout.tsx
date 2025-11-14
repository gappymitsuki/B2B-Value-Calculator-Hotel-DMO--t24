// Admin App Root Layout
// 管理画面ルートレイアウト

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gappy Admin - B2B Value Calculator",
  description: "Internal tool for calculating partner value and pricing",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
