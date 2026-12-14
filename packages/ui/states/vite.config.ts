import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Serves /states/<name> for every component, and /looks/<look> for the looks showcase screen:
// `pnpm --filter @internal/ui states`. The showcase's photo comes from the site's sample images,
// served from the site's public folder, so no picture is copied here.
export default defineConfig({
  root: import.meta.dirname,
  publicDir: "../../../apps/site/public",
  plugins: [react(), tailwindcss()],
  appType: "spa",
  server: { port: 4401, strictPort: true },
  preview: { port: 4402, strictPort: true },
  build: { outDir: "../dist-states", emptyOutDir: true },
});
