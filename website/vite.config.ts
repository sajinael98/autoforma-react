import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: {
    alias: { "autoforma-react": fileURLToPath(new URL("../src/lib/index.ts", import.meta.url)) },
    dedupe: ["react", "react-dom", "react-hook-form"],
  },
});
