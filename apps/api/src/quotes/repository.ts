import pg from "pg";
import type { NewQuote, QuoteStatus } from "./validation.js";

export interface Quote {
  id: string;
  client: { id: string; name: string };
  title: string;
  amount: number;
  status: QuoteStatus;
  sentAt: Date;
  statusChangedAt: Date;
}

export interface QuoteSummary {
  /** Cotizaciones enviadas o respondidas, que aún no se ganan ni se pierden. */
  pending: {
    count: number;
    amount: number;
    /** Las que llevan más tiempo sin cambiar de estado. */
    oldest: Quote[];
  };
  won: number;
  lost: number;
  /** Ganadas / (ganadas + perdidas), entre 0 y 1. null si aún no hay ninguna. */
  closeRate: number | null;
}

export class UnknownClientError extends Error {}

export interface QuoteRepository {
  list(): Promise<Quote[]>;
  summarize(): Promise<QuoteSummary>;
  /** Lanza UnknownClientError si el cliente no existe. */
  create(quote: NewQuote): Promise<Quote>;
  /** Devuelve undefined si la cotización no existe. */
  changeStatus(id: string, status: QuoteStatus): Promise<Quote | undefined>;
}

interface QuoteRow {
  id: string;
  client_id: string;
  client_name: string;
  title: string;
  amount: string;
  status: QuoteStatus;
  sent_at: Date;
  status_changed_at: Date;
}

interface TotalsRow {
  pending: string;
  pending_amount: string;
  won: string;
  lost: string;
}

const OLDEST_LIMIT = 5;
const FOREIGN_KEY_VIOLATION = "23503";

/** Une el nombre del cliente a las filas de quotes, sean de la tabla o recién escritas. */
const selectFrom = (source: string) => `
  SELECT q.id, q.client_id, c.name AS client_name, q.title, q.amount, q.status,
         q.sent_at, q.status_changed_at
  FROM ${source} q JOIN clients c ON c.id = q.client_id`;

export function createQuoteRepository(pool: pg.Pool): QuoteRepository {
  return {
    async list() {
      const { rows } = await pool.query<QuoteRow>(
        `${selectFrom("quotes")} ORDER BY q.sent_at DESC, q.id DESC`,
      );
      return rows.map(toQuote);
    },

    async summarize() {
      const [totals, oldest] = await Promise.all([
        pool.query<TotalsRow>(`
          SELECT count(*) FILTER (WHERE status IN ('sent', 'answered')) AS pending,
                 coalesce(sum(amount) FILTER (WHERE status IN ('sent', 'answered')), 0) AS pending_amount,
                 count(*) FILTER (WHERE status = 'won') AS won,
                 count(*) FILTER (WHERE status = 'lost') AS lost
          FROM quotes`),
        pool.query<QuoteRow>(
          `${selectFrom("quotes")}
           WHERE q.status IN ('sent', 'answered')
           ORDER BY q.status_changed_at, q.id LIMIT $1`,
          [OLDEST_LIMIT],
        ),
      ]);
      const row = totals.rows[0]!;
      const won = Number(row.won);
      const lost = Number(row.lost);
      return {
        pending: {
          count: Number(row.pending),
          amount: Number(row.pending_amount),
          oldest: oldest.rows.map(toQuote),
        },
        won,
        lost,
        closeRate: won + lost > 0 ? won / (won + lost) : null,
      };
    },

    async create({ clientId, title, amount }) {
      try {
        const { rows } = await pool.query<QuoteRow>(
          `WITH created AS (
             INSERT INTO quotes (client_id, title, amount) VALUES ($1, $2, $3) RETURNING *
           ) ${selectFrom("created")}`,
          [clientId, title, amount],
        );
        return toQuote(rows[0]!);
      } catch (error) {
        if (error instanceof pg.DatabaseError && error.code === FOREIGN_KEY_VIOLATION) {
          throw new UnknownClientError();
        }
        throw error;
      }
    },

    async changeStatus(id, status) {
      // En SET, "status" todavía es el valor anterior a este cambio.
      const { rows } = await pool.query<QuoteRow>(
        `WITH updated AS (
           UPDATE quotes
           SET status = $2,
               status_changed_at = CASE WHEN status = $2 THEN status_changed_at ELSE now() END
           WHERE id = $1 RETURNING *
         ) ${selectFrom("updated")}`,
        [id, status],
      );
      return rows[0] && toQuote(rows[0]);
    },
  };
}

function toQuote(row: QuoteRow): Quote {
  return {
    id: row.id,
    client: { id: row.client_id, name: row.client_name },
    title: row.title,
    // pg entrega bigint como texto. El máximo permitido cabe con exactitud en un número.
    amount: Number(row.amount),
    status: row.status,
    sentAt: row.sent_at,
    statusChangedAt: row.status_changed_at,
  };
}
