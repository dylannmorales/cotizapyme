import type { Quote, QuoteRepository } from "../../src/quotes/repository.js";

export const quote: Quote = {
  id: "1",
  client: { id: "1", name: "Ana" },
  title: "Pintura",
  amount: 1000,
  status: "sent",
  sentAt: new Date("2026-01-01T12:00:00Z"),
  statusChangedAt: new Date("2026-01-01T12:00:00Z"),
};

/** Repositorio en memoria para probar las rutas sin PostgreSQL. */
export function fakeQuotes(overrides: Partial<QuoteRepository> = {}): QuoteRepository {
  return {
    list: async () => [quote],
    create: async ({ title, amount }) => ({ ...quote, title, amount }),
    changeStatus: async (id, status) => ({ ...quote, id, status }),
    ...overrides,
  };
}
