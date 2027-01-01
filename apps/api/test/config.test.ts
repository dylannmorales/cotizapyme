import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";

const DATABASE_URL = "postgresql://usuario:clave@localhost:5432/prueba";

describe("loadConfig", () => {
  it("usa el puerto 3000 si no se indica otro", () => {
    expect(loadConfig({ DATABASE_URL })).toEqual({
      databaseUrl: DATABASE_URL,
      port: 3000,
      secureCookie: true,
    });
  });

  it.each(["1", "65535"])("acepta el puerto límite %s", (PORT) => {
    expect(loadConfig({ DATABASE_URL, PORT }).port).toBe(Number(PORT));
  });

  it.each(["0", "65536", "-1", "80.5", "1e3", "abc", " "])("rechaza el puerto %j", (PORT) => {
    expect(() => loadConfig({ DATABASE_URL, PORT })).toThrow("PORT");
  });

  it("permite la cookie sin HTTPS solo si se pide de forma explícita", () => {
    expect(loadConfig({ DATABASE_URL, COOKIE_SECURE: "" }).secureCookie).toBe(true);
    expect(loadConfig({ DATABASE_URL, COOKIE_SECURE: "false" }).secureCookie).toBe(false);
    expect(() => loadConfig({ DATABASE_URL, COOKIE_SECURE: "no" })).toThrow("COOKIE_SECURE");
  });

  it.each([undefined, ""])("explica que falta DATABASE_URL (%j)", (value) => {
    expect(() => loadConfig({ DATABASE_URL: value })).toThrow("Falta DATABASE_URL");
  });

  it.each(["no-es-una-url", "mysql://usuario:secreta@localhost/prueba"])(
    "rechaza una dirección que no es de PostgreSQL, sin mostrarla",
    (value) => {
      let message = "";
      try {
        loadConfig({ DATABASE_URL: value });
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message).toContain("no es una dirección de PostgreSQL válida");
      expect(message).not.toContain(value);
    },
  );
});
