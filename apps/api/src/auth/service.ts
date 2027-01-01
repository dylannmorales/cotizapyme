import { createHash, randomBytes } from "node:crypto";
import type pg from "pg";
import { hashPassword, verifyPassword } from "./password.js";

export interface User {
  id: string;
  email: string;
}

export interface Session {
  user: User;
  /** Valor secreto de la cookie. En la base solo queda su hash. */
  token: string;
}

export const SESSION_DAYS = 7;

export interface AuthService {
  /** Devuelve undefined si el correo o la contraseña no son correctos. */
  login(email: string, password: string): Promise<Session | undefined>;
  /** Devuelve undefined si la sesión no existe, venció o se cerró. */
  findUser(token: string): Promise<User | undefined>;
  logout(token: string): Promise<void>;
}

// Se compara contra este hash cuando el correo no existe, para tardar lo mismo y no
// revelar qué correos están registrados. Ninguna contraseña coincide con él.
const UNKNOWN_USER_HASH = `${"A".repeat(22)}.${"A".repeat(43)}`;

const hashToken = (token: string) => createHash("sha256").update(token).digest();

export function createAuthService(pool: pg.Pool): AuthService {
  return {
    async login(email, password) {
      const { rows } = await pool.query<User & { password_hash: string }>(
        "SELECT id, email, password_hash FROM users WHERE lower(email) = lower($1)",
        [email],
      );
      const row = rows[0];
      const valid = await verifyPassword(password, row?.password_hash ?? UNKNOWN_USER_HASH);
      if (!row || !valid) return undefined;

      const token = randomBytes(32).toString("base64url");
      await pool.query("DELETE FROM sessions WHERE expires_at <= now()");
      await pool.query(
        "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))",
        [hashToken(token), row.id, SESSION_DAYS],
      );
      return { user: { id: row.id, email: row.email }, token };
    },

    async findUser(token) {
      const { rows } = await pool.query<User>(
        `SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = $1 AND s.expires_at > now()`,
        [hashToken(token)],
      );
      return rows[0];
    },

    async logout(token) {
      await pool.query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
    },
  };
}

/** Crea el usuario o, si ya existe, cambia su contraseña y cierra sus sesiones. */
export async function saveUser(pool: pg.Pool, email: string, password: string): Promise<"created" | "updated"> {
  // Una sola instrucción: no puede quedar la contraseña nueva con sesiones antiguas.
  // xmax vale 0 solo en las filas recién insertadas.
  const { rows } = await pool.query<{ created: boolean }>(
    `WITH saved AS (
       INSERT INTO users (email, password_hash) VALUES ($1, $2)
       ON CONFLICT (lower(email)) DO UPDATE SET password_hash = excluded.password_hash
       RETURNING id, xmax = 0 AS created
     ), closed AS (
       DELETE FROM sessions WHERE user_id IN (SELECT id FROM saved)
     )
     SELECT created FROM saved`,
    [email, await hashPassword(password)],
  );
  return rows[0]!.created ? "created" : "updated";
}
