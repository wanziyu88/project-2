import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    host: "127.0.0.1",
    port: 5180,
    strictPort: true,
    watch: { ignored: ["**/tmp/**", "**/output/**"] },
  },
  build: {
    outDir: "dist/personal-forest-preview",
    rollupOptions: {
      input: fileURLToPath(
        new URL("./personal-forest-preview.html", import.meta.url),
      ),
    },
  },
});
