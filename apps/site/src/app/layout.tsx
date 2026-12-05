import type { Metadata } from "next";
import type { ReactNode } from "react";
// Geist and Geist Mono as self-hosted variable fonts: the page loads no font from another site.
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kolam",
  description: "An open-source React UI kit you copy into your app, theme and own.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
