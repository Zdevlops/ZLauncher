import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const host = process.env.TAURI_DEV_HOST;
const android = process.env.BUILD_TARGET === "android";

export default defineConfig({
  base: android ? "./" : "/",
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: "ws", host, port: 1421 } : undefined,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  build: {
    target: "chrome105",
    minify: "esbuild",
    sourcemap: false,
    outDir: android ? "dist-android" : "dist",
    rollupOptions: android
      ? { input: { main: "index.html" } }
      : { input: { main: "index.html", overlay: "overlay.html" } },
  },
});
