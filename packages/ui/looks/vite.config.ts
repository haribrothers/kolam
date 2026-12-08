import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Serves the looks prototype: `pnpm --filter @internal/ui looks`.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react(), tailwindcss()],
  appType: "spa",
  server: { port: 4403, strictPort: true },
  preview: { port: 4404, strictPort: true },
  build: { outDir: "../dist-looks", emptyOutDir: true },
});
