import { loadConfig } from "./config.js";
import { migrate } from "./migrations.js";

try {
  const applied = await migrate(loadConfig(process.env).databaseUrl);
  console.log(applied.length > 0 ? `Migraciones aplicadas: ${applied.join(", ")}` : "La base ya está al día.");
} catch (error) {
  console.error("No se pudo migrar la base:", error instanceof Error ? error.message || error : error);
  process.exitCode = 1;
}
