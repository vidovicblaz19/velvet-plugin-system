import { defineConfig } from "vite";
import solidPlugin from "vite-plugin-solid";

export default defineConfig({
  plugins: [
    solidPlugin({
      solid: {
        moduleName: "@velvet/solid-sdk",
        generate: "universal",
      },
    }),
  ],
  build: {
    target: "es2019",
    minify: false,
    lib: {
      entry: "src/main.tsx",
      name: "VelvetApp",
      formats: ["es", "iife"],
      fileName: (format) => `velvet-quickjs.${format === "es" ? "mjs" : "js"}`,
    },
    rollupOptions: {
      external: [],
    },
  },
  resolve: {
    alias: {
      "~": new URL("./src", import.meta.url).pathname,
    },
    dedupe: ["solid-js"],
  },
});