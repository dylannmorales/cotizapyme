import { existsSync } from "node:fs";
import request from "supertest";
import { afterEach, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { checkDatabase, createPool } from "../src/db.js";

const envFile = new URL("../../../.env", import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

afterEach(() => {
  vi.restoreAllMocks();
});

async function getHealth(databaseUrl: string) {
  const pool = createPool(databaseUrl);
  try {
    return await request(createApp({ checkDatabase: () => checkDatabase(pool) })).get("/api/health");
  } finally {
    await pool.end();
  }
}

it("responde 200 con PostgreSQL real", async () => {
  const res = await getHealth(loadConfig(process.env).databaseUrl);
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: "ok", database: "ok" });
});

it("responde 503 si no hay un PostgreSQL escuchando", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const res = await getHealth("postgresql://usuario:clave@127.0.0.1:1/prueba");
  expect(res.status).toBe(503);
});
