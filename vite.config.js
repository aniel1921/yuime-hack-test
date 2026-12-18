import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { host: "127.0.0.1" },
  // 会員データ（約1.1MB）を同梱しているため警告の上限を引き上げる
  build: { chunkSizeWarningLimit: 2000 },
});
