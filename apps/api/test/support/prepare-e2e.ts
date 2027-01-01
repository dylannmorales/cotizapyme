import pg from "pg";
import { loadConfig } from "../../src/config.js";
import { migrate } from "../../src/migrations.js";

// Crea desde cero la base de las pruebas E2E. El nombre está fijo para que este
// script nunca pueda borrar la base de desarrollo.
const NAME = "cotizapyme_e2e";
const url = new URL(loadConfig(process.env).databaseUrl);
if (url.pathname !== `/${NAME}`) throw new Error(`Las pruebas E2E solo pueden usar la base ${NAME}.`);

const server = new URL(url);
server.pathname = "/postgres";
const client = new pg.Client({ connectionString: server.href });
await client.connect();
await client.query(`DROP DATABASE IF EXISTS ${NAME} WITH (FORCE)`);
await client.query(`CREATE DATABASE ${NAME}`);
await client.end();
await migrate(url.href);
