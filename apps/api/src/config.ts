export interface Config {
  databaseUrl: string;
  port: number;
  /** Exige HTTPS para la cookie de sesión. */
  secureCookie: boolean;
}

/** Valida la configuración al arrancar, para fallar pronto y con un mensaje claro. */
export function loadConfig(env: NodeJS.ProcessEnv): Config {
  return {
    databaseUrl: parseDatabaseUrl(env.DATABASE_URL),
    port: parsePort(env.PORT),
    secureCookie: parseSecureCookie(env.COOKIE_SECURE),
  };
}

function parseDatabaseUrl(value: string | undefined): string {
  if (!value) {
    throw new Error("Falta DATABASE_URL. Copia .env.example como .env.");
  }
  // El mensaje no incluye el valor, porque contiene la contraseña.
  if (!URL.canParse(value) || !/^postgres(ql)?:$/.test(new URL(value).protocol)) {
    throw new Error("DATABASE_URL no es una dirección de PostgreSQL válida.");
  }
  return value;
}

function parsePort(value: string | undefined): number {
  if (!value) return 3000;
  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error("PORT debe ser un número entero entre 1 y 65535.");
  }
  return port;
}

// Si falta la variable se exige HTTPS: un olvido al publicar no debe exponer sesiones.
function parseSecureCookie(value: string | undefined): boolean {
  if (!value || value === "true") return true;
  if (value === "false") return false;
  throw new Error("COOKIE_SECURE debe ser true o false.");
}
