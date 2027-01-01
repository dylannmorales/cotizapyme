import request from "supertest";
import { afterEach, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { createClientRepository } from "../src/clients/repository.js";
import { checkDatabase, createPool } from "../src/db.js";
import { createQuoteRepository } from "../src/quotes/repository.js";
import { developmentDatabaseUrl } from "./support/database.js";

afterEach(() => {
  vi.restoreAllMocks();
});

async function getHealth(databaseUrl: string) {
  const pool = createPool(databaseUrl);
  try {
    const app = createApp({
      checkDatabase: () => checkDatabase(pool),
      clients: createClientRepository(pool),
      quotes: createQuoteRepository(pool),
    });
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
