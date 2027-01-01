import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";
import { SESSION_FILE, user } from "./e2e/user.js";

const isCI = Boolean(process.env.CI);
// Puertos y base propios, para no usar los servidores ni los datos de desarrollo.
const API_URL = "http://localhost:3100";
const WEB_URL = "http://localhost:5273";

if (existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL. Copia .env.example como .env.");
const databaseUrl = new URL(process.env.DATABASE_URL);
databaseUrl.pathname = "/cotizapyme_e2e";

export default defineConfig({
  testDir: "e2e",
  // Las pruebas comparten una base. De a una, los totales del panel son predecibles.
  workers: 1,
  forbidOnly: isCI,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: WEB_URL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "setup", testMatch: "*.setup.ts" },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], storageState: SESSION_FILE },
      dependencies: ["setup"],
    },
  ],
  webServer: [
    {
      command: "npm run start:e2e -w @cotizapyme/api",
      url: `${API_URL}/api/health`,
      env: {
        DATABASE_URL: databaseUrl.href,
        PORT: "3100",
        COOKIE_SECURE: "false",
        E2E_EMAIL: user.email,
        E2E_PASSWORD: user.password,
      },
    },
    {
      // Vite rechaza un segundo servidor del mismo proyecto. Aquí es intencional: permite
      // ejecutar las pruebas con "npm run dev" abierto.
      command: "npm run dev -w @cotizapyme/web -- --port 5273 --bypass-lock",
      url: WEB_URL,
      env: { API_URL },
    },
  ],
});
