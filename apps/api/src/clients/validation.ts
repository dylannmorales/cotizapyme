import {
  hasControlCharacters,
  requiredTextError,
  toRecord,
  type FieldErrors,
  type ValidationResult,
} from "../validation.js";

export interface NewClient {
  name: string;
  email: string | null;
}

const MAX_EMAIL = 254;
// Solo detecta errores de escritura evidentes. Que el correo exista únicamente
// se puede confirmar enviando un mensaje.
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function validateNewClient(body: unknown): ValidationResult<NewClient> {
  const input = toRecord(body);
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : (input.email ?? "");
  const fields: FieldErrors<NewClient> = {};

  const nameError = requiredTextError(name, {
    label: "El nombre",
    max: 120,
    missing: "Escribe el nombre del cliente.",
  });
  if (nameError) fields.name = nameError;

  if (typeof email !== "string" || (email && !isEmail(email))) {
    fields.email = "Escribe un correo válido, como nombre@empresa.cl.";
  }

  if (fields.name || fields.email) return { ok: false, fields };
  return { ok: true, value: { name, email: (email as string) || null } };
}

export function isEmail(value: string): boolean {
  return value.length <= MAX_EMAIL && EMAIL.test(value) && !hasControlCharacters(value);
}
