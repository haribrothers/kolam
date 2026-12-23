import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import mdxPosts from "./templates/blog/vite/components/mdx-posts.ts";

export default defineConfig({
  // The blog template's posts are MDX, read with the plugin the template installs.
  plugins: [mdxPosts(), react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    // Nearly 3,000 jsdom tests share a CI runner, where a heavy one can pass 5 s.
    testTimeout: 30_000,
    include: [
      "src/**/*.test.tsx",
      "lib/**/*.test.ts",
      "lib/**/*.test.tsx",
      "effects/**/*.test.tsx",
      "blocks/**/*.test.ts",
      "blocks/**/*.test.tsx",
      "templates/**/*.test.ts",
      "templates/**/*.test.tsx",
      "test/**/*.test.ts",
      "test/**/*.test.tsx",
    ],
  },
});
