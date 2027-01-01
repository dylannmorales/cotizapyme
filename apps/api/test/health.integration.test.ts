import request from "supertest";
import { afterEach, expect, it, vi } from "vitest";
import { checkDatabase, createPool } from "../src/db.js";
import { createTestApp } from "./support/app.js";
import { developmentDatabaseUrl } from "./support/database.js";

afterEach(() => {
  vi.restoreAllMocks();
});

async function getHealth(databaseUrl: string) {
  const pool = createPool(databaseUrl);
  try {
    const app = createTestApp({ checkDatabase: () => checkDatabase(pool) });
    return await request(app).get("/api/health");
  } finally {
    await pool.end();
  }
}

it("responde 200 con PostgreSQL real", async () => {
  const res = await getHealth(developmentDatabaseUrl());
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: "ok", database: "ok" });
});

it("responde 503 si no hay un PostgreSQL escuchando", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const res = await getHealth("postgresql://usuario:clave@127.0.0.1:1/prueba");
  expect(res.status).toBe(503);
});
