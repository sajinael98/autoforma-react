import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [
          { name: "syntax", test: /highlight\.js[\\/]/ },
          { name: "docs-content", test: /\?raw$/ },
        ] },
      },
    },
  },
  resolve: {
    alias: { "autoforma-react": fileURLToPath(new URL("../src/lib/index.ts", import.meta.url)) },
    dedupe: ["react", "react-dom", "react-hook-form"],
  },
});
