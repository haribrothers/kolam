import type { Metadata } from "next";
import { SizeSamples } from "./size-samples";

export const metadata: Metadata = {
  title: "Control sizes · Kolam",
  robots: { index: false },
};

/** Internal fixture for the cross-component size checks. Not linked. */
export default function SizesPage() {
  return <SizeSamples />;
}
