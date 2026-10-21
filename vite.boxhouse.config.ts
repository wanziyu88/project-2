import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { host: "127.0.0.1", port: 5176, strictPort: true },
  build: {
    outDir: "dist/boxhouse-preview",
    rollupOptions: {
      input: fileURLToPath(new URL("./boxhouse-preview.html", import.meta.url)),
    },
  },
});
