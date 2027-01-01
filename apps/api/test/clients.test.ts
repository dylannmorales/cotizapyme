import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { DuplicateEmailError, type ClientRepository } from "../src/clients/repository.js";
import { validateNewClient } from "../src/clients/validation.js";
import { fakeClients } from "./support/fake-clients.js";
import { fakeQuotes } from "./support/fake-quotes.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("validateNewClient", () => {
  it("quita los espacios de los extremos", () => {
    expect(validateNewClient({ name: "  Ana  ", email: " ana@example.com " })).toEqual({
      ok: true,
      value: { name: "Ana", email: "ana@example.com" },
    });
  });

  it.each([undefined, null, "", "   "])("acepta un cliente sin correo (%j)", (email) => {
    expect(validateNewClient({ name: "Ana", email })).toEqual({ ok: true, value: { name: "Ana", email: null } });
  });

  it.each(["a".repeat(120), "Ñandú & O'Higgins", "<b>Ana</b>"])("acepta el nombre %j", (name) => {
    expect(validateNewClient({ name })).toMatchObject({ ok: true, value: { name } });
  });

  it.each([undefined, null, "", "   ", 5, "a".repeat(121), "Ana\u0000", "Ana\nPérez"])(
    "rechaza el nombre %j",
    (name) => {
      expect(validateNewClient({ name })).toEqual({ ok: false, fields: { name: expect.any(String) } });
    },
  );

  it.each(["ana", "ana@", "@example.com", "ana@example", "a b@example.com", "ana@example..com", 5, {}, `${"a".repeat(243)}@example.com`])(
    "rechaza el correo %j",
    (email) => {
      expect(validateNewClient({ name: "Ana", email })).toEqual({ ok: false, fields: { email: expect.any(String) } });
    },
  );

  it("acepta un correo de 254 caracteres", () => {
    expect(validateNewClient({ name: "Ana", email: `${"a".repeat(242)}@example.com` }).ok).toBe(true);
  });

  it.each([undefined, null, [], "texto"])("rechaza el cuerpo %j", (body) => {
    expect(validateNewClient(body).ok).toBe(false);
  });

  it("informa todos los campos con error a la vez", () => {
    expect(validateNewClient({ email: "ana" })).toEqual({
      ok: false,
      fields: { name: expect.any(String), email: expect.any(String) },
    });
  });
});

describe("/api/clients", () => {
  const api = (overrides?: Partial<ClientRepository>) =>
    request(createApp({ checkDatabase: async () => {}, clients: fakeClients(overrides), quotes: fakeQuotes() }));

  it("lista los clientes", async () => {
    const client = { id: "1", name: "Ana", email: null };
    const res = await api({ list: async () => [client] }).get("/api/clients");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ clients: [client] });
  });

  it("crea un cliente", async () => {
    const res = await api().post("/api/clients").send({ name: " Ana " });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ client: { id: "1", name: "Ana", email: null } });
  });

  it("responde 400 con el detalle por campo y no guarda", async () => {
    const create = vi.fn<ClientRepository["create"]>();
    const res = await api({ create }).post("/api/clients").send({ name: "" });
    expect(res.status).toBe(400);
    expect(res.body.fields).toEqual({ name: "Escribe el nombre del cliente." });
    expect(create).not.toHaveBeenCalled();
  });

  it("responde 400 si no hay cuerpo", async () => {
    expect((await api().post("/api/clients")).status).toBe(400);
  });

  it("responde 409 si el correo ya existe", async () => {
    const create = async () => {
      throw new DuplicateEmailError();
    };
    const res = await api({ create }).post("/api/clients").send({ name: "Ana", email: "ana@example.com" });
    expect(res.status).toBe(409);
    expect(res.body.fields).toEqual({ email: "Ya hay un cliente con este correo." });
  });

  it("responde 500 sin revelar el error interno", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const list = async () => {
      throw new Error("detalle interno");
    };
    const res = await api({ list }).get("/api/clients");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Error interno" });
  });
});
