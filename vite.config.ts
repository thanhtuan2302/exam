import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { cpSync } from "node:fs";
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    tailwind(),
    {
      name: "copy-audio",
      apply: "build",
      writeBundle() {
        cpSync("assets/audio", "dist/assets/audio", { recursive: true });
      },
    },
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: "vocabulary", test: /vocabulary\.js$/ }],
        },
      },
      input: ["index.html", "grammar.html"],
    },
  },
});
