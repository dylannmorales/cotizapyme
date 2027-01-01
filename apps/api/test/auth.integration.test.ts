import type pg from "pg";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { createAuthService, saveUser, type AuthService } from "../src/auth/service.js";
import { createPool } from "../src/db.js";
import { createTestDatabase } from "./support/database.js";

const EMAIL = "ana@example.com";
let database: Awaited<ReturnType<typeof createTestDatabase>>;
let pool: pg.Pool;
let auth: AuthService;

beforeAll(async () => {
  database = await createTestDatabase();
  pool = createPool(database.url);
  auth = createAuthService(pool);
});
beforeEach(async () => {
  await pool.query("TRUNCATE users CASCADE");
  await saveUser(pool, EMAIL, "original");
});
afterAll(async () => {
  await pool?.end();
  await database?.drop();
});

it("inicia sesión sin distinguir mayúsculas en el correo", async () => {
  const session = await auth.login("ANA@example.com", "original");
  expect(session?.user.email).toBe(EMAIL);
  expect(await auth.findUser(session!.token)).toEqual(session!.user);
});

it("rechaza una contraseña incorrecta y un correo desconocido", async () => {
  expect(await auth.login(EMAIL, "otra")).toBeUndefined();
  expect(await auth.login("nadie@example.com", "original")).toBeUndefined();
});

it("no guarda ni la contraseña ni el valor de la cookie", async () => {
  const session = await auth.login(EMAIL, "original");
  const { rows } = await pool.query("SELECT u.*, s.* FROM users u JOIN sessions s ON s.user_id = u.id");
  expect(rows).toHaveLength(1);
  expect(rows[0].password_hash).not.toContain("original");
  expect(rows[0].token_hash.equals(Buffer.from(session!.token))).toBe(false);
});

it("cierra solo la sesión indicada", async () => {
  const first = await auth.login(EMAIL, "original");
  const second = await auth.login(EMAIL, "original");
  await auth.logout(first!.token);
  expect(await auth.findUser(first!.token)).toBeUndefined();
  expect(await auth.findUser(second!.token)).toBeDefined();
});

it("no acepta una sesión vencida y la elimina en el siguiente ingreso", async () => {
  const session = await auth.login(EMAIL, "original");
  await pool.query("UPDATE sessions SET expires_at = now()");
  expect(await auth.findUser(session!.token)).toBeUndefined();
  await auth.login(EMAIL, "original");
  expect((await pool.query("SELECT 1 FROM sessions")).rowCount).toBe(1);
});

it("al renovar la contraseña invalida la anterior y cierra las sesiones", async () => {
  const session = await auth.login(EMAIL, "original");
  expect(await saveUser(pool, "Ana@Example.com", "nueva")).toBe("updated");
  expect(await auth.findUser(session!.token)).toBeUndefined();
  expect(await auth.login(EMAIL, "original")).toBeUndefined();
  expect(await auth.login(EMAIL, "nueva")).toBeDefined();
});
