import type pg from "pg";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { createClientRepository, type Client } from "../src/clients/repository.js";
import { createPool } from "../src/db.js";
import { createQuoteRepository, UnknownClientError, type QuoteRepository } from "../src/quotes/repository.js";
import { QUOTE_STATUSES } from "../src/quotes/validation.js";
import { createTestDatabase } from "./support/database.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let pool: pg.Pool;
let quotes: QuoteRepository;
let client: Client;

beforeAll(async () => {
  database = await createTestDatabase();
  pool = createPool(database.url);
  quotes = createQuoteRepository(pool);
});
beforeEach(async () => {
  await pool.query("TRUNCATE clients CASCADE");
  client = await createClientRepository(pool).create({ name: "Ana", email: null });
});
afterAll(async () => {
  await pool?.end();
  await database?.drop();
});

it("crea una cotización enviada, con su cliente y el monto máximo exacto", async () => {
  const created = await quotes.create({ clientId: client.id, title: "Pintura", amount: 999_999_999_999 });
  expect(created).toMatchObject({
    client: { id: client.id, name: "Ana" },
    title: "Pintura",
    amount: 999_999_999_999,
    status: "sent",
    sentAt: expect.any(Date),
  });
  expect(await quotes.list()).toEqual([created]);
});

it("lista primero la más reciente", async () => {
  for (const title of ["Primera", "Segunda"]) await quotes.create({ clientId: client.id, title, amount: 1 });
  expect((await quotes.list()).map((quote) => quote.title)).toEqual(["Segunda", "Primera"]);
});

it("rechaza un cliente que no existe", async () => {
  await expect(quotes.create({ clientId: "999999999999999999", title: "Pintura", amount: 1 })).rejects.toThrow(
    UnknownClientError,
  );
});

it("permite pasar de cualquier estado a cualquier otro", async () => {
  const { id } = await quotes.create({ clientId: client.id, title: "Pintura", amount: 1 });
  for (const from of QUOTE_STATUSES) {
    for (const to of QUOTE_STATUSES) {
      await quotes.changeStatus(id, from);
      expect((await quotes.changeStatus(id, to))?.status).toBe(to);
      expect((await quotes.list())[0]?.status).toBe(to);
    }
  }
});

it("actualiza la fecha del estado solo si el estado cambia", async () => {
  const created = await quotes.create({ clientId: client.id, title: "Pintura", amount: 1 });
  const same = await quotes.changeStatus(created.id, "sent");
  expect(same?.statusChangedAt).toEqual(created.statusChangedAt);

  await pool.query("UPDATE quotes SET status_changed_at = '2020-01-01'");
  const won = await quotes.changeStatus(created.id, "won");
  expect(won?.statusChangedAt.getFullYear()).toBeGreaterThan(2020);
  expect(won?.sentAt).toEqual(created.sentAt);
});

it("no cambia nada si la cotización no existe", async () => {
  expect(await quotes.changeStatus("999999999999999999", "won")).toBeUndefined();
});
