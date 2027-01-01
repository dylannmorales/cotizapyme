import type pg from "pg";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { createClientRepository } from "../src/clients/repository.js";
import { createPool } from "../src/db.js";
import { createQuoteRepository, type QuoteRepository } from "../src/quotes/repository.js";
import type { QuoteStatus } from "../src/quotes/validation.js";
import { sendReminders } from "../src/reminders/job.js";
import { createMailer, type SendMail } from "../src/reminders/mailer.js";
import { createTestDatabase } from "./support/database.js";
import { startSmtpServer } from "./support/smtp.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let smtp: Awaited<ReturnType<typeof startSmtpServer>>;
let pool: pg.Pool;
let quotes: QuoteRepository;
let sendMail: SendMail;
let clientId: string;

beforeAll(async () => {
  smtp = await startSmtpServer();
  sendMail = createMailer({ smtpUrl: smtp.url, from: "app@example.com", to: "pyme@example.com" });
  database = await createTestDatabase();
  pool = createPool(database.url);
  quotes = createQuoteRepository(pool);
});
beforeEach(async () => {
  smtp.inbox.length = 0;
  await pool.query("TRUNCATE clients CASCADE");
  clientId = (await createClientRepository(pool).create({ name: "Doña Ñusta", email: "clienta@example.com" })).id;
});
afterAll(async () => {
  await pool?.end();
  await database?.drop();
  await smtp?.close();
});

/** Crea una cotización cuyo último cambio de estado fue hace el tiempo indicado. */
async function createQuote(title: string, waiting: string, status: QuoteStatus = "sent"): Promise<string> {
  const { id } = await quotes.create({ clientId, title, amount: 1500 });
  await pool.query("UPDATE quotes SET status = $2, status_changed_at = now() - $3::interval WHERE id = $1", [
    id,
    status,
    waiting,
  ]);
  return id;
}

const setReminded = (id: string, ago: string) =>
  pool.query("UPDATE quotes SET reminded_at = now() - $2::interval WHERE id = $1", [id, ago]);

it("envía a la pyme un solo correo con las que llevan 3 días o más, primero la más antigua", async () => {
  await createQuote("Límite", "72 hours");
  await createQuote("Reparación de cañerías", "10 days", "answered");
  await createQuote("Reciente", "71 hours 59 minutes");
  await createQuote("Ganada", "10 days", "won");
  await createQuote("Perdida", "10 days", "lost");

  expect(await sendReminders(pool, sendMail)).toBe(2);
  expect(smtp.inbox).toHaveLength(1);
  const [mail] = smtp.inbox;
  expect(mail?.to).toMatchObject({ text: "pyme@example.com" });
  expect(mail?.subject).toBe("2 cotizaciones sin movimiento");
  expect(mail?.text).toMatch(/Reparación de cañerías, para Doña Ñusta[^]*10 días[^]*Límite[^]*3 días/);
  expect(mail?.text).not.toMatch(/Reciente|Ganada|Perdida|clienta@example\.com/);
});

it("no envía nada si no hay cotizaciones que recordar", async () => {
  await createQuote("Reciente", "1 day");
  expect(await sendReminders(pool, sendMail)).toBe(0);
  expect(smtp.inbox).toHaveLength(0);
});

it("no repite el aviso al ejecutarse dos veces seguidas", async () => {
  await createQuote("Pintura", "4 days");
  expect(await sendReminders(pool, sendMail)).toBe(1);
  expect(await sendReminders(pool, sendMail)).toBe(0);
  expect(smtp.inbox).toHaveLength(1);
});

it.each([
  ["2 days", 0],
  ["70 hours", 0],
  // La tarea diaria partió 10 minutos antes que la vez anterior.
  ["71 hours 50 minutes", 1],
  ["3 days", 1],
])("con un aviso hace %s incluye %d", async (ago, expected) => {
  await setReminded(await createQuote("Pintura", "10 days"), ago);
  expect(await sendReminders(pool, sendMail)).toBe(expected);
});

it("cuenta de nuevo desde el cambio de estado posterior al aviso", async () => {
  const id = await createQuote("Pintura", "10 days");
  await sendReminders(pool, sendMail);
  await quotes.changeStatus(id, "answered");
  expect(await sendReminders(pool, sendMail)).toBe(0);

  await pool.query("UPDATE quotes SET status_changed_at = now() - interval '3 days', reminded_at = now() - interval '4 days'");
  expect(await sendReminders(pool, sendMail)).toBe(1);
});

it("lo intenta de nuevo si el servidor de correo no responde", async () => {
  await createQuote("Pintura", "4 days");
  const broken = createMailer({ smtpUrl: "smtp://127.0.0.1:1", from: "app@example.com", to: "pyme@example.com" });
  await expect(sendReminders(pool, broken)).rejects.toThrow();
  expect(await sendReminders(pool, sendMail)).toBe(1);
});

it("envía una sola vez si hay dos ejecuciones simultáneas", async () => {
  await createQuote("Pintura", "4 days");
  let finish = () => {};
  const slowMail = vi.fn<SendMail>(() => new Promise((resolve) => (finish = resolve)));
  const first = sendReminders(pool, slowMail);
  await vi.waitFor(() => expect(slowMail).toHaveBeenCalledOnce());

  expect(await sendReminders(pool, sendMail)).toBe("busy");
  finish();
  expect(await first).toBe(1);
  expect(smtp.inbox).toHaveLength(0);
});
