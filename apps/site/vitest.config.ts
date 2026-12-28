import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests of the site's build checks, navigation rules and a few client components; pages are
// covered by Playwright. Component tests pick jsdom with a `@vitest-environment` comment.
export default defineConfig({
  // The site's own `@/` paths, as tsconfig.json maps them.
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "scripts/**/*.test.ts"],
    environment: "node",
    setupFiles: ["./vitest.setup.ts"],
  },
});
