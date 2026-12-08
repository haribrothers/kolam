import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// A production build of the motion test pages, so the tests see the chunks an app would ship.
// Motion (motion.dev) gets its own chunk name, so a test can tell when it loads.
const motionLibrary = /node_modules[\\/].*[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/;

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react(), tailwindcss()],
  appType: "spa",
  preview: { port: 4412, strictPort: true },
  build: {
    outDir: "../../dist-e2e",
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        entryFileNames: "assets/entry-[hash].js",
        chunkFileNames: (chunk) =>
          chunk.moduleIds.some((id) => motionLibrary.test(id))
            ? "assets/motion-library-[hash].js"
            : "assets/[name]-[hash].js",
      },
    },
  },
});
