import type pg from "pg";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { createClientRepository, DuplicateEmailError, type ClientRepository } from "../src/clients/repository.js";
import { createPool } from "../src/db.js";
import { migrate } from "../src/migrations.js";
import { createTestDatabase } from "./support/database.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let pool: pg.Pool;
let clients: ClientRepository;

beforeAll(async () => {
  database = await createTestDatabase();
  pool = createPool(database.url);
  clients = createClientRepository(pool);
});
beforeEach(async () => {
  await pool.query("TRUNCATE clients CASCADE");
});
afterAll(async () => {
  await pool?.end();
  await database?.drop();
});

it("no repite las migraciones ya aplicadas", async () => {
  expect(await migrate(database.url)).toEqual([]);
});

it("guarda un cliente y lo devuelve en la lista", async () => {
  const created = await clients.create({ name: "Ferretería Ñandú", email: "ventas@example.com" });
  expect(created).toMatchObject({ name: "Ferretería Ñandú", email: "ventas@example.com" });
  expect(await clients.list()).toEqual([created]);
});

it("ordena por nombre sin distinguir mayúsculas", async () => {
  for (const name of ["Carla", "ana", "Bruno"]) await clients.create({ name, email: null });
  expect((await clients.list()).map((client) => client.name)).toEqual(["ana", "Bruno", "Carla"]);
});

it("acepta nombres repetidos y varios clientes sin correo", async () => {
  await clients.create({ name: "Juan", email: null });
  await clients.create({ name: "Juan", email: null });
  expect(await clients.list()).toHaveLength(2);
});

it("guarda como texto un nombre con SQL", async () => {
  const name = "O'Higgins'); DROP TABLE clients; --";
  await clients.create({ name, email: null });
  expect((await clients.list())[0]?.name).toBe(name);
});

it("rechaza el mismo correo con otras mayúsculas", async () => {
  await clients.create({ name: "Uno", email: "hola@example.com" });
  await expect(clients.create({ name: "Dos", email: "HOLA@example.com" })).rejects.toThrow(DuplicateEmailError);
});

it("guarda solo uno si llegan dos altas simultáneas con el mismo correo", async () => {
  const client = { name: "Uno", email: "hola@example.com" };
  const results = await Promise.allSettled([clients.create(client), clients.create(client)]);
  expect(results.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
  expect(await clients.list()).toHaveLength(1);
});
