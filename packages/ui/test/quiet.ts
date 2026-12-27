import type { QuietProps } from "../lib/background/background";

/** The quiet zone's defaults, the same for every background. */
export const quietZoneDefaults: QuietProps = {
  quietZone: "soft",
  quietPadding: 16,
  quietFeather: 80,
  quietShape: "ellipse",
};
