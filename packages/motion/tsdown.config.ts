import { defineConfig } from "tsdown";

export default defineConfig({
  // MotionPresence (@kolamui/motion/presence) and KolamWipe (@kolamui/motion/transition) are
  // entries of their own, so apps that never animate an exit or a page change don't carry them.
  entry: ["src/index.ts", "src/presence.tsx", "src/transition.tsx"],
  format: "esm",
  platform: "browser",
  target: "es2022",
  dts: true,
  clean: true,
  // The wrappers use hooks, so React Server Components treat the entry as client code.
  banner: { js: '"use client";' },
  copy: [{ from: "src/styles.css", to: "dist" }],
});
