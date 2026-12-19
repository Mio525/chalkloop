import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: { assetsInlineLimit: 500000, chunkSizeWarningLimit: 900 },
});
