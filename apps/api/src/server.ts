import { createApp } from "./app.js";
import { createAuthService } from "./auth/service.js";
import { createClientRepository } from "./clients/repository.js";
import { loadConfig, type Config } from "./config.js";
import { checkDatabase, createPool } from "./db.js";
import { createQuoteRepository } from "./quotes/repository.js";

const config = readConfigOrExit();
const pool = createPool(config.databaseUrl);
const app = createApp({
  checkDatabase: () => checkDatabase(pool),
  auth: createAuthService(pool),
  secureCookie: config.secureCookie,
  clients: createClientRepository(pool),
  quotes: createQuoteRepository(pool),
});

const server = app.listen(config.port, (error) => {
  if (error) {
    console.error("La API no pudo arrancar:", error.message);
    process.exit(1);
  }
  console.log(`API disponible en http://localhost:${config.port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    // Termina las peticiones en curso antes de cerrar las conexiones.
    server.close(() => void pool.end());
  });
}

function readConfigOrExit(): Config {
  try {
    return loadConfig(process.env);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
