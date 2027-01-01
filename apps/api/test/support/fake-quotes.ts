import type { Quote, QuoteRepository, QuoteSummary } from "../../src/quotes/repository.js";

export const quote: Quote = {
  id: "1",
  client: { id: "1", name: "Ana" },
  title: "Pintura",
  amount: 1000,
  status: "sent",
  sentAt: new Date("2026-01-01T12:00:00Z"),
  statusChangedAt: new Date("2026-01-01T12:00:00Z"),
};

export const summary: QuoteSummary = {
  pending: { count: 1, amount: 1000, oldest: [quote] },
  won: 3,
  lost: 1,
  closeRate: 0.75,
};

/** Repositorio en memoria para probar las rutas sin PostgreSQL. */
export function fakeQuotes(overrides: Partial<QuoteRepository> = {}): QuoteRepository {
  return {
    list: async () => [quote],
    summarize: async () => summary,
    create: async ({ title, amount }) => ({ ...quote, title, amount }),
    changeStatus: async (id, status) => ({ ...quote, id, status }),
    ...overrides,
  };
}
