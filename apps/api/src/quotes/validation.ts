import { requiredTextError, toRecord, type FieldErrors, type ValidationResult } from "../validation.js";

export const QUOTE_STATUSES = ["sent", "answered", "won", "lost"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export interface NewQuote {
  clientId: string;
  title: string;
  /** Pesos chilenos, sin decimales. */
  amount: number;
}

const MAX_AMOUNT = 999_999_999_999;

/** Un id es un entero positivo en texto. 18 dígitos siempre caben en un bigint. */
export function isId(value: unknown): value is string {
  return typeof value === "string" && /^[1-9]\d{0,17}$/.test(value);
}

export function validateNewQuote(body: unknown): ValidationResult<NewQuote> {
  const { clientId, title: rawTitle, amount } = toRecord(body);
  const title = typeof rawTitle === "string" ? rawTitle.trim() : "";
  const fields: FieldErrors<NewQuote> = {};

  const titleError = requiredTextError(title, {
    label: "El detalle",
    max: 160,
    missing: "Escribe qué cotizaste.",
  });
  if (titleError) fields.title = titleError;
  if (!isId(clientId)) fields.clientId = "Elige un cliente.";
  if (!isAmount(amount)) {
    fields.amount = "Escribe un monto en pesos, entre 1 y 999.999.999.999 y sin decimales.";
  }

  if (!isId(clientId) || !isAmount(amount) || titleError) return { ok: false, fields };
  return { ok: true, value: { clientId, title, amount } };
}

export function validateStatus(body: unknown): ValidationResult<{ status: QuoteStatus }> {
  const status = QUOTE_STATUSES.find((known) => known === toRecord(body).status);
  if (!status) return { ok: false, fields: { status: "Elige un estado válido." } };
  return { ok: true, value: { status } };
}

function isAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_AMOUNT;
}
