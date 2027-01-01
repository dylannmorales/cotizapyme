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
}

export async function listQuotes(signal: AbortSignal): Promise<Quote[]> {
  return (await getJson<{ quotes: Quote[] }>("/api/quotes", signal)).quotes;
}

/** El monto va como null si no se pudo interpretar. La API responde con el mensaje. */
export function createQuote(data: { clientId: string; title: string; amount: number | null }) {
  return sendJson<{ quote: Quote }>("POST", "/api/quotes", data);
}

export function changeStatus(id: string, status: QuoteStatus) {
  return sendJson<{ quote: Quote }>("PATCH", `/api/quotes/${id}`, { status });
}
