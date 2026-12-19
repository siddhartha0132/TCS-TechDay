import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const API = process.env.API_URL || "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // /static serves the sample bank statements; ui_strings.js is imported from ../frontend
    proxy: { "/api": API, "/static": API },
    fs: { allow: [".."] },
  },
  build: {
    assetsInlineLimit: 0, // the server's CSP allows 'self' only, so never inline fonts as data: URLs
    chunkSizeWarningLimit: 1100, // three.js, loaded lazily
  },
});
