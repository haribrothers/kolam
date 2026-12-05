import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Serves /states/<name> for every component: `pnpm --filter @internal/ui states`.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react(), tailwindcss()],
  appType: "spa",
  server: { port: 4401, strictPort: true },
  preview: { port: 4402, strictPort: true },
  build: { outDir: "../dist-states", emptyOutDir: true },
});
