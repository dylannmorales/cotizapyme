import request from "supertest";
import { createApp, type AppDependencies } from "../../src/app.js";
import type { AuthService } from "../../src/auth/service.js";
import { fakeClients } from "./fake-clients.js";
import { fakeQuotes } from "./fake-quotes.js";

export const user = { id: "1", email: "ana@example.com" };
const TOKEN = "sesion-vigente";

export function fakeAuth(overrides: Partial<AuthService> = {}): AuthService {
  return {
    login: async (email, password) =>
      email === user.email && password === "correcta" ? { user, token: TOKEN } : undefined,
    findUser: async (token) => (token === TOKEN ? user : undefined),
    logout: async () => {},
    ...overrides,
  };
}

/** Crea la app con dependencias en memoria, para probar las rutas sin PostgreSQL. */
export function createTestApp(overrides: Partial<AppDependencies> = {}) {
  return createApp({
    checkDatabase: async () => {},
    auth: fakeAuth(),
    secureCookie: true,
    clients: fakeClients(),
    quotes: fakeQuotes(),
    ...overrides,
  });
}

/** Cliente HTTP con una sesión vigente. */
export function signedInApi(overrides?: Partial<AppDependencies>) {
  return request.agent(createTestApp(overrides)).set("Cookie", `session=${TOKEN}`);
}
