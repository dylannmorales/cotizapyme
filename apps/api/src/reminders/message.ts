import type { QuoteStatus } from "../quotes/validation.js";

export interface DueQuote {
  id: string;
  title: string;
  clientName: string;
  amount: number;
  status: QuoteStatus;
  /** Días completos desde el último cambio de estado. */
  daysWaiting: number;
}

export interface Message {
  subject: string;
  text: string;
}

const STATUS_LABELS: Record<QuoteStatus, string> = {
  sent: "Enviada",
  answered: "Respondida",
  won: "Ganada",
  lost: "Perdida",
};

const amountFormatter = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });

export function buildReminder(quotes: DueQuote[]): Message {
  const count = quotes.length === 1 ? "1 cotización" : `${quotes.length} cotizaciones`;
  const lines = quotes.map(
    (quote) =>
      `- ${quote.title}, para ${quote.clientName}\n` +
      `  ${amountFormatter.format(quote.amount)}. ${STATUS_LABELS[quote.status]}, ${quote.daysWaiting} días sin movimiento.`,
  );
  return {
    subject: `${count} sin movimiento`,
    text: [
      `Tienes ${count} sin movimiento. Conviene contactar a tu cliente:`,
      ...lines,
      "Si ya tienes respuesta, actualiza el estado en CotizaPyme para dejar de recibir este aviso.",
    ].join("\n\n"),
  };
}
