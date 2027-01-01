import { fileURLToPath } from "node:url";
import { runner } from "node-pg-migrate";

// Sirve tanto desde src/ como desde dist/, que están al mismo nivel.
const dir = fileURLToPath(new URL("../migrations", import.meta.url));

/** Aplica las migraciones pendientes y devuelve sus nombres. */
export async function migrate(databaseUrl: string): Promise<string[]> {
  const applied = await runner({
    databaseUrl,
    dir,
    direction: "up",
    migrationsTable: "migrations",
    log: () => {},
  });
  return applied.map((migration) => migration.name);
}
