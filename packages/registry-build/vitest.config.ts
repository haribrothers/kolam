import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The build tests build the whole registry, which can take over 5 s on a shared CI runner.
    testTimeout: 30_000,
  },
});
