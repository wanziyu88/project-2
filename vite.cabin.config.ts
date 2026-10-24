import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    host: "127.0.0.1",
    port: 5178,
    strictPort: true,
    open: false,
    watch: { ignored: ["**/tmp/**", "**/output/**"] },
  },
  build: {
    outDir: "dist/cabin-preview",
    rollupOptions: {
      input: fileURLToPath(new URL("./cabin-preview.html", import.meta.url)),
    },
  },
});
