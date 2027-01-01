export interface Config {
  databaseUrl: string;
  port: number;
}

/** Valida la configuración al arrancar, para fallar pronto y con un mensaje claro. */
export function loadConfig(env: NodeJS.ProcessEnv): Config {
  return {
    databaseUrl: parseDatabaseUrl(env.DATABASE_URL),
    port: parsePort(env.PORT),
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
