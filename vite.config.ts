import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: { port: 8080 },
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes("node_modules/phaser") ? "phaser" : undefined),
      },
    },
  },
});
