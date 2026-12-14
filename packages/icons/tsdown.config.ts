import { defineConfig } from "tsdown";

export default defineConfig({
  // Each pack adapter is an entry of its own, so an app carries only the pack it uses. The data
  // and the avatar art have no React, so the CLI and servers can read them.
  entry: [
    "src/index.ts",
    "src/data.ts",
    "src/avatar.ts",
    "src/lucide.tsx",
    "src/phosphor.tsx",
    "src/tabler.tsx",
    "src/heroicons.tsx",
    "src/remix.tsx",
    "src/hugeicons.tsx",
  ],
  format: "esm",
  platform: "browser",
  target: "es2022",
  dts: true,
  clean: true,
  // Icons read their pack from context, so React Server Components treat them as client code.
  banner: (chunk) => (/^(data|avatar)\./.test(chunk.fileName) ? "" : '"use client";'),
});
