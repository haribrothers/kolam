import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kolam starter",
  description: "A Next.js app ready for Kolam components.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // The saved light or dark mode is on <html> before React starts, so the two may differ here.
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  );
}
