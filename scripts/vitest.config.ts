import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Repository-level checks: release scripts, starter mirrors and the local git hooks.
export default defineConfig({
  root: fileURLToPath(new URL("..", import.meta.url)),
  test: {
    include: ["scripts/test/**/*.test.ts"],
    environment: "node",
    testTimeout: 60_000,
  },
});
