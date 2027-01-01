import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { fakeClients } from "./support/fake-clients.js";
import { fakeQuotes } from "./support/fake-quotes.js";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("GET /api/health", () => {
  it("responde 200 cuando la base de datos contesta", async () => {
    const app = createApp({ checkDatabase: async () => {}, clients: fakeClients(), quotes: fakeQuotes() });
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", database: "ok" });
  });

  it("responde 503 sin revelar el error interno cuando la base falla", async () => {
    const app = createApp({
      clients: fakeClients(),
      quotes: fakeQuotes(),
      checkDatabase: async () => {
        throw new Error("detalle interno");
      },
    });
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: "error", database: "unavailable" });
  });
});

describe("errores generales", () => {
  const app = createApp({ checkDatabase: async () => {}, clients: fakeClients(), quotes: fakeQuotes() });

  it("responde 404 en JSON si la ruta no existe", async () => {
    const res = await request(app).get("/api/no-existe");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Ruta no encontrada" });
  });

  it("responde 400 en JSON si el cuerpo está mal formado", async () => {
    const res = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{mal");
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Solicitud no válida" });
  });
});
