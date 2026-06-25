import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import path from "path";

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true,
        // ✅ 核心保留：同步模式下 AI 响应慢，必须设置超长超时时间
        // 300000ms = 5分钟
        timeout: 300000,
        proxyTimeout: 300000,

        // ✅ 简化逻辑：同步模式不需要手动修改 Response Header
        configure: (proxy, _options) => {
          proxy.on("error", (err, _req, _res) => {
            console.error("Vite Proxy Error:", err);
          });
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
