import { defineConfig } from "vitest/config";

// Unit tests of the site's build checks and navigation rules; pages are covered by Playwright.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
    environment: "node",
  },
});
