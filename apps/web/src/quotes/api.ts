import { getJson, sendJson } from "../http";

export const STATUS_LABELS = {
  sent: "Enviada",
  answered: "Respondida",
  won: "Ganada",
  lost: "Perdida",
};

export type QuoteStatus = keyof typeof STATUS_LABELS;

export interface Quote {
  id: string;
  client: { id: string; name: string };
  title: string;
  amount: number;
  status: QuoteStatus;
  sentAt: string;
  statusChangedAt: string;
}

export interface QuoteSummary {
  pending: { count: number; amount: number; oldest: Quote[] };
  won: number;
  lost: number;
  /** Entre 0 y 1, o null si aún no hay cotizaciones ganadas ni perdidas. */
  closeRate: number | null;
}

export async function listQuotes(signal: AbortSignal): Promise<Quote[]> {
  return (await getJson<{ quotes: Quote[] }>("/api/quotes", signal)).quotes;
}

export function getSummary(signal: AbortSignal): Promise<QuoteSummary> {
  return getJson<QuoteSummary>("/api/quotes/summary", signal);
}

/** El monto va como null si no se pudo interpretar. La API responde con el mensaje. */
export function createQuote(data: { clientId: string; title: string; amount: number | null }) {
  return sendJson<{ quote: Quote }>("POST", "/api/quotes", data);
}

export function changeStatus(id: string, status: QuoteStatus) {
  return sendJson<{ quote: Quote }>("PATCH", `/api/quotes/${id}`, { status });
}
