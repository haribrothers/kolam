import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  platform: "browser",
  target: "es2022",
  dts: true,
  clean: true,
  // The wrappers use hooks, so React Server Components treat the entry as client code.
  banner: { js: '"use client";' },
  copy: [{ from: "src/styles.css", to: "dist" }],
});
