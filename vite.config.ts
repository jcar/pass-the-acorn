import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Served from https://passtheacorn.com/
export default defineConfig({
  base: "/",
  plugins: [react()],
});
