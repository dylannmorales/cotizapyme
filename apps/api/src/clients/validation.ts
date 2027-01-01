export interface NewClient {
  name: string;
  email: string | null;
}

export type FieldErrors = Partial<Record<keyof NewClient, string>>;

export type ValidationResult =
  | { ok: true; value: NewClient }
  | { ok: false; fields: FieldErrors };

const MAX_NAME = 120;
const MAX_EMAIL = 254;
// Solo detecta errores de escritura evidentes. Que el correo exista únicamente
// se puede confirmar enviando un mensaje.
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const CONTROL_CHARACTERS = /\p{Cc}/u;

export function validateNewClient(body: unknown): ValidationResult {
  const input = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : (input.email ?? "");
  const fields: FieldErrors = {};

  if (!name) {
    fields.name = "Escribe el nombre del cliente.";
  } else if (name.length > MAX_NAME) {
    fields.name = `El nombre no puede superar los ${MAX_NAME} caracteres.`;
  } else if (CONTROL_CHARACTERS.test(name)) {
    fields.name = "El nombre contiene caracteres no permitidos.";
  }

  if (typeof email !== "string" || (email && !isEmail(email))) {
    fields.email = "Escribe un correo válido, como nombre@empresa.cl.";
  }

  if (fields.name || fields.email) return { ok: false, fields };
  return { ok: true, value: { name, email: (email as string) || null } };
}

function isEmail(value: string): boolean {
  return value.length <= MAX_EMAIL && EMAIL.test(value) && !CONTROL_CHARACTERS.test(value);
}
