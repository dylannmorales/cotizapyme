import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

// Costo recomendado por OWASP para scrypt. Usa unos 32 MB por comprobación.
const OPTIONS: ScryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const KEY_LENGTH = 32;
const SALT_LENGTH = 16;

/** Genera una contraseña de 128 bits, imposible de adivinar por intentos. */
export function generatePassword(): string {
  return randomBytes(16).toString("base64url");
}

/** Devuelve "sal.clave" en base64url. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const key = await derive(password, salt);
  return `${salt.toString("base64url")}.${key.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt = "", key = ""] = stored.split(".");
  const expected = Buffer.from(key, "base64url");
  const actual = await derive(password, Buffer.from(salt, "base64url"));
  // timingSafeEqual exige el mismo largo. Un hash dañado no debe lanzar un error.
  return expected.length === KEY_LENGTH && timingSafeEqual(actual, expected);
}

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, OPTIONS, (error, key) => (error ? reject(error) : resolve(key)));
  });
}
