import { defineConfig, devices } from "@playwright/test";

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "e2e",
  forbidOnly: isCI,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:5173",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm run dev -w @cotizapyme/api",
      // "port" solo espera a que la API escuche. Si la base falla, lo informa la prueba.
      port: 3000,
      reuseExistingServer: !isCI,
    },
    {
      command: "npm run dev -w @cotizapyme/web",
      url: "http://localhost:5173",
      reuseExistingServer: !isCI,
    },
  ],
});
