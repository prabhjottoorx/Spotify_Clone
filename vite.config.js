import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const proxy = {
  "/api/itunes": {
    target: "https://itunes.apple.com",
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/itunes/, ""),
  },
  "/api/audius": {
    target: "https://discoveryprovider.audius.co",
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/audius/, ""),
  },
};

// base "./" makes the built site work from any folder
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: { proxy },
  preview: { proxy },
});
