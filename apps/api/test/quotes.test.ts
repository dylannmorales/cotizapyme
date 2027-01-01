import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { UnknownClientError, type QuoteRepository } from "../src/quotes/repository.js";
import { validateNewQuote } from "../src/quotes/validation.js";
import { fakeClients } from "./support/fake-clients.js";
import { fakeQuotes } from "./support/fake-quotes.js";

const valid = { clientId: "1", title: "Pintura", amount: 1000 };

describe("validateNewQuote", () => {
  it("quita los espacios del detalle", () => {
    expect(validateNewQuote({ ...valid, title: "  Pintura " })).toEqual({ ok: true, value: valid });
  });

  it.each([1, 999_999_999_999])("acepta el monto límite %d", (amount) => {
    expect(validateNewQuote({ ...valid, amount }).ok).toBe(true);
  });

  it.each([0, -1, 1.5, 1_000_000_000_000, NaN, "1000", null, undefined])("rechaza el monto %j", (amount) => {
    expect(validateNewQuote({ ...valid, amount })).toEqual({ ok: false, fields: { amount: expect.any(String) } });
  });

  it("acepta un detalle de 160 caracteres", () => {
    expect(validateNewQuote({ ...valid, title: "a".repeat(160) }).ok).toBe(true);
  });

  it.each([undefined, 5, "", "   ", "a".repeat(161), "Pintura\u0000"])("rechaza el detalle %j", (title) => {
    expect(validateNewQuote({ ...valid, title })).toEqual({ ok: false, fields: { title: expect.any(String) } });
  });

  it.each([undefined, 1, "", "0", "-1", "1.5", "abc", "1".repeat(19)])("rechaza el cliente %j", (clientId) => {
    expect(validateNewQuote({ ...valid, clientId })).toEqual({
      ok: false,
      fields: { clientId: "Elige un cliente." },
    });
  });

  it("informa todos los campos con error a la vez", () => {
    const result = validateNewQuote(undefined);
    expect(result.ok ? [] : Object.keys(result.fields).sort()).toEqual(["amount", "clientId", "title"]);
  });
});

describe("/api/quotes", () => {
  const api = (overrides?: Partial<QuoteRepository>) =>
    request(
      createApp({ checkDatabase: async () => {}, clients: fakeClients(), quotes: fakeQuotes(overrides) }),
    );

  it("lista las cotizaciones", async () => {
    const res = await api().get("/api/quotes");
    expect(res.status).toBe(200);
    expect(res.body.quotes).toEqual([
      expect.objectContaining({ title: "Pintura", status: "sent", sentAt: "2026-01-01T12:00:00.000Z" }),
    ]);
  });

  it("entrega el resumen del panel", async () => {
    const res = await api().get("/api/quotes/summary");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ pending: { count: 1, amount: 1000 }, won: 3, lost: 1, closeRate: 0.75 });
    expect(res.body.pending.oldest[0].client.name).toBe("Ana");
  });

  it("crea una cotización", async () => {
    const res = await api().post("/api/quotes").send(valid);
    expect(res.status).toBe(201);
    expect(res.body.quote).toMatchObject({ title: "Pintura", amount: 1000, status: "sent" });
  });

  it("responde 400 con el detalle por campo y no guarda", async () => {
    const create = vi.fn<QuoteRepository["create"]>();
    const res = await api({ create }).post("/api/quotes").send({ ...valid, amount: 0 });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.fields)).toEqual(["amount"]);
    expect(create).not.toHaveBeenCalled();
  });

  it("responde 400 en el campo cliente si el cliente no existe", async () => {
    const create = async () => {
      throw new UnknownClientError();
    };
    const res = await api({ create }).post("/api/quotes").send(valid);
    expect(res.status).toBe(400);
    expect(res.body.fields).toEqual({ clientId: "Este cliente ya no existe." });
  });

  it("cambia el estado", async () => {
    const res = await api().patch("/api/quotes/7").send({ status: "won" });
    expect(res.status).toBe(200);
    expect(res.body.quote).toMatchObject({ id: "7", status: "won" });
  });

  it.each([{}, { status: "ganada" }, { status: null }])("rechaza el estado %j", async (body) => {
    const res = await api().patch("/api/quotes/1").send(body);
    expect(res.status).toBe(400);
    expect(res.body.fields).toEqual({ status: "Elige un estado válido." });
  });

  it("responde 404 si la cotización no existe", async () => {
    const res = await api({ changeStatus: async () => undefined }).patch("/api/quotes/9").send({ status: "won" });
    expect(res.status).toBe(404);
  });

  it("responde 404 sin consultar la base si el id está mal formado", async () => {
    const changeStatus = vi.fn<QuoteRepository["changeStatus"]>();
    const res = await api({ changeStatus }).patch("/api/quotes/abc").send({ status: "won" });
    expect(res.status).toBe(404);
    expect(changeStatus).not.toHaveBeenCalled();
  });
});
