import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Served from https://jcar.github.io/pass-the-acorn/
export default defineConfig({
  base: "/pass-the-acorn/",
  plugins: [react()],
});
