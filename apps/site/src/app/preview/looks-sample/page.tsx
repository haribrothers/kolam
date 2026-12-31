import type { Metadata } from "next";
import { LooksSampleEntry } from "./looks-sample-entry";

export const metadata: Metadata = {
  title: "Looks sample",
  robots: { index: false },
};

/**
 * One small screen of components drawn in a look, for the looks' checks:
 * `?look=<look id>`, `?mode=light|dark`, `?theme=high-contrast`, `?transparency=reduce`,
 * `?radius=none` and `?effects=glass-refraction,specular`, which runs those component effects and adds
 * a button that opens a dialog.
 */
export default function LooksSamplePage() {
  return <LooksSampleEntry />;
}
