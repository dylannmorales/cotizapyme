import type pg from "pg";
import type { QuoteStatus } from "../quotes/validation.js";
import type { SendMail } from "./mailer.js";
import { buildReminder, type DueQuote } from "./message.js";

// Número arbitrario que identifica esta tarea entre los bloqueos de PostgreSQL.
const LOCK_ID = 5_030_001;

interface DueRow {
  id: string;
  title: string;
  client_name: string;
  amount: string;
  status: QuoteStatus;
  days_waiting: number;
}

/**
 * Envía un correo con las cotizaciones sin movimiento y devuelve cuántas incluyó.
 * Devuelve "busy" si otra ejecución ya está en curso.
 */
export async function sendReminders(pool: pg.Pool, sendMail: SendMail): Promise<number | "busy"> {
  const db = await pool.connect();
  let locked = false;
  try {
    // Impide que dos ejecuciones simultáneas envíen el mismo aviso. No bloquea las
    // cotizaciones, así que se pueden seguir editando mientras sale el correo.
    const lock = await db.query<{ locked: boolean }>("SELECT pg_try_advisory_lock($1) AS locked", [LOCK_ID]);
    locked = lock.rows[0]!.locked;
    if (!locked) return "busy";

    const quotes = await findDueQuotes(db);
    if (quotes.length === 0) return 0;

    // Se marca después de enviar: si el correo falla, se reintenta la próxima vez.
    await sendMail(buildReminder(quotes));
    await db.query("UPDATE quotes SET reminded_at = now() WHERE id = ANY($1::bigint[])", [
      quotes.map((quote) => quote.id),
    ]);
    return quotes.length;
  } finally {
    // Cerrar la conexión también libera el bloqueo, incluso si se cortó.
    db.release(locked);
  }
}

async function findDueQuotes(db: pg.PoolClient): Promise<DueQuote[]> {
  // La hora de tolerancia evita que una tarea diaria que parte un poco antes que la
  // vez anterior postergue el aviso un día completo.
  const { rows } = await db.query<DueRow>(`
    SELECT q.id, q.title, c.name AS client_name, q.amount, q.status,
           floor(extract(epoch FROM now() - q.status_changed_at) / 86400)::int AS days_waiting
    FROM quotes q JOIN clients c ON c.id = q.client_id
    WHERE q.status IN ('sent', 'answered')
      AND q.status_changed_at <= now() - interval '72 hours'
      AND (q.reminded_at IS NULL
           OR q.reminded_at < q.status_changed_at
           OR q.reminded_at <= now() - interval '71 hours')
    ORDER BY q.status_changed_at, q.id`);
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    clientName: row.client_name,
    amount: Number(row.amount),
    status: row.status,
    daysWaiting: row.days_waiting,
  }));
}
