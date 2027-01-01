import pg from "pg";
import type { NewClient } from "./validation.js";

export interface Client {
  /** Texto, porque un bigint puede no caber con exactitud en un número de JavaScript. */
  id: string;
  name: string;
  email: string | null;
}

export class DuplicateEmailError extends Error {}

export interface ClientRepository {
  list(): Promise<Client[]>;
  /** Lanza DuplicateEmailError si el correo ya está registrado. */
  create(client: NewClient): Promise<Client>;
}

const UNIQUE_VIOLATION = "23505";

export function createClientRepository(pool: pg.Pool): ClientRepository {
  return {
    async list() {
      const { rows } = await pool.query<Client>(
        "SELECT id, name, email FROM clients ORDER BY lower(name), id",
      );
      return rows;
    },

    async create({ name, email }) {
      try {
        // Los valores van como parámetros, nunca dentro del SQL.
        const { rows } = await pool.query<Client>(
          "INSERT INTO clients (name, email) VALUES ($1, $2) RETURNING id, name, email",
          [name, email],
        );
        return rows[0]!;
      } catch (error) {
        if (
          error instanceof pg.DatabaseError &&
          error.code === UNIQUE_VIOLATION &&
          error.constraint === "clients_email_unique"
        ) {
          throw new DuplicateEmailError();
        }
        throw error;
      }
    },
  };
}
