import { defineMotionPreset } from "@kolamui/motion";

/**
 * drop-in: its movement is in drop-in.css. `reduced` is what it plays with reduced motion:
 * "fade" (a short fade) or "none".
 */
export default defineMotionPreset({
  name: "drop-in",
  reduced: "fade",
});

// Adds the name to the presets <Motion preset="…"> accepts.
declare module "@kolamui/motion" {
  interface CustomMotionPresets {
    "drop-in": true;
  }
}
