import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "MedNexa",
  description: "AI-assisted medical management platform",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
