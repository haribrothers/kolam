import type { Metadata } from "next";
import { OverviewSheet } from "./overview-sheet";

export const metadata: Metadata = {
  title: "Components overview · Kolam",
  robots: { index: false },
};

/** Internal: the shared size, corner, focus and state system in light and dark. Not linked yet. */
export default function OverviewPage() {
  return <OverviewSheet />;
}
