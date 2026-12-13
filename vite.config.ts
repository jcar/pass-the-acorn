import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Served from https://passtheacorn.com/
export default defineConfig({
  base: "/",
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // React and Motion change rarely, so they get their own files and stay cached when the app or the cards change.
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "react";
          if (/node_modules\/(motion|framer-motion|motion-dom|motion-utils)\//.test(id)) return "motion";
        },
      },
    },
  },
});
