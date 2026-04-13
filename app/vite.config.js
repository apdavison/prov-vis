import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const devEnvConfig = {
  name: "dev-env-config",
  configureServer(server) {
    server.middlewares.use("/env-config.js", (_req, res) => {
      const baseUrl = process.env.PROV_API_BASE_URL ?? "https://prov-api.apps.dev-adacloud.ebrains.eu";
      res.setHeader("Content-Type", "application/javascript");
      res.end(`window.__env = { baseUrl: "${baseUrl}" };`);
    });
  },
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), devEnvConfig],
  assetsInclude: ["**/*.njk"],
  test: {
    globals: true,
    environment: "jsdom",
    coverage: {
      provider: "v8", // or "istanbul"
    },
    setupFiles: ["./__tests__/setup.js"],
  },
});
