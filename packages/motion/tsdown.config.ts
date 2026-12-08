import { defineConfig } from "tsdown";

export default defineConfig({
  // MotionPresence is its own entry (@kolamui/motion/presence), so apps that never animate an exit
  // don't carry it.
  entry: ["src/index.ts", "src/presence.tsx"],
  format: "esm",
  platform: "browser",
  target: "es2022",
  dts: true,
  clean: true,
  // The wrappers use hooks, so React Server Components treat the entry as client code.
  banner: { js: '"use client";' },
  copy: [{ from: "src/styles.css", to: "dist" }],
});
