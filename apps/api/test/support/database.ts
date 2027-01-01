import { existsSync } from "node:fs";
import pg from "pg";
import { loadConfig } from "../../src/config.js";
import { migrate } from "../../src/migrations.js";

const envFile = new URL("../../../../.env", import.meta.url);

export function developmentDatabaseUrl(): string {
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  return loadConfig(process.env).databaseUrl;
}

/** Crea una base vacía y migrada, para que las pruebas no toquen la de desarrollo. */
export async function createTestDatabase() {
  const name = `cotizapyme_test_${process.pid}_${Date.now()}`;
  await runOnServer(`CREATE DATABASE ${name}`);
  const url = new URL(developmentDatabaseUrl());
  url.pathname = `/${name}`;
  await migrate(url.href);
  return {
    url: url.href,
    drop: () => runOnServer(`DROP DATABASE ${name} WITH (FORCE)`),
  };
}

async function runOnServer(sql: string): Promise<void> {
  const client = new pg.Client({ connectionString: developmentDatabaseUrl() });
  await client.connect();
  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
}
