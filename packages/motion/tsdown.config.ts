import { defineConfig } from "tsdown";

export default defineConfig({
  // MotionPresence (@kolamui/motion/presence), KolamWipe (@kolamui/motion/transition) and
  // MotionLayout (@kolamui/motion/layout) are entries of their own, so apps that never animate an
  // exit, a page change or a move don't carry them.
  entry: ["src/index.ts", "src/layout.tsx", "src/presence.tsx", "src/transition.tsx"],
  format: "esm",
  platform: "browser",
  target: "es2022",
  dts: true,
  clean: true,
  // The wrappers use hooks, so React Server Components treat the entry as client code.
  banner: { js: '"use client";' },
  copy: [{ from: "src/styles.css", to: "dist" }],
});
