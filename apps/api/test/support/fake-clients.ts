import type { ClientRepository } from "../../src/clients/repository.js";

/** Repositorio en memoria para probar las rutas sin PostgreSQL. */
export function fakeClients(overrides: Partial<ClientRepository> = {}): ClientRepository {
  return {
    list: async () => [],
    create: async (client) => ({ id: "1", ...client }),
    ...overrides,
  };
}
