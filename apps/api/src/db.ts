import pg from "pg";

export function createPool(databaseUrl: string): pg.Pool {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    // Sin estos límites, una base caída dejaría las peticiones esperando.
    connectionTimeoutMillis: 2000,
    query_timeout: 5000,
  });
  // pg emite "error" si se corta una conexión inactiva. Sin este manejador,
  // Node terminaría el proceso completo.
  pool.on("error", (error) => {
    console.error("Se perdió una conexión con PostgreSQL:", error.message);
  });
  return pool;
}

export async function checkDatabase(pool: pg.Pool): Promise<void> {
  await pool.query("SELECT 1");
}
