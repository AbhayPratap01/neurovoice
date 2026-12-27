import { cpSync, mkdirSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** Gives each page its own index.html, so refreshing /detect works on any static host. */
const pageCopies = {
  name: "page-copies",
  closeBundle() {
    for (const page of ["detect", "results"]) {
      mkdirSync(`dist/${page}`, { recursive: true });
      cpSync("dist/index.html", `dist/${page}/index.html`);
    }
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), pageCopies],
});
