import { defineConfig, mergeConfig } from "vite";
import base from "./vite.config";
export default mergeConfig(
  base,
  defineConfig({
    build: { outDir: "dist-landing", rollupOptions: { input: "landing.html" } },
  }),
);
