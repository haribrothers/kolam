import { defineConfig, devices } from "@playwright/test";

// Visual tests: every component's states demo in light, dark and high contrast at the default
// density, and right to left in light, with both primitives compared against one baseline.
// Baselines are made in the same Linux image CI uses (scripts/visual/update-baselines.sh).
// VISUAL_PORT moves the preview server, so a local run never reuses another checkout's server.
// VISUAL_SNAPSHOT_DIR points the screenshots at a scratch folder, to check that runs repeat
// without touching the committed baselines.
const port = Number(process.env.VISUAL_PORT ?? 4402);
const snapshots = process.env.VISUAL_SNAPSHOT_DIR ?? "{testDir}/__screenshots__";

export default defineConfig({
  testDir: "visual",
  testMatch: /.*\.visual\.ts/,
  snapshotPathTemplate: `${snapshots}/{arg}{ext}`,
  outputDir: "visual-results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never", outputFolder: "visual-report" }]]
    : "list",
  // A machine without a graphics card, CI's included, draws every shader on its processor: a page of
  // seven at once can take most of a minute there.
  timeout: 120_000,
  expect: {
    timeout: 30_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: "disabled" },
  },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${port}`,
    viewport: { width: 1024, height: 768 },
    reducedMotion: "reduce",
    // A browser keeps 16 WebGL canvases and drops the oldest ones past that. A page of states may
    // hold more, and which of them were left would differ from run to run.
    launchOptions: { args: ["--max-active-webgl-contexts=64"] },
  },
  webServer: {
    command: `pnpm exec vite build --config states/vite.config.ts && pnpm exec vite preview --config states/vite.config.ts --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
