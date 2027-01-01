export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; fields: FieldErrors<T> };

const CONTROL_CHARACTERS = /\p{Cc}/u;

export function hasControlCharacters(value: string): boolean {
  return CONTROL_CHARACTERS.test(value);
}

/** Permite leer campos de un cuerpo que puede ser cualquier cosa. */
export function toRecord(body: unknown): Record<string, unknown> {
  return (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
}

/** Devuelve el mensaje de error de un texto obligatorio, o undefined si es válido. */
export function requiredTextError(
  value: string,
  { label, max, missing }: { label: string; max: number; missing: string },
): string | undefined {
  if (!value) return missing;
  if (value.length > max) return `${label} no puede superar los ${max} caracteres.`;
  if (hasControlCharacters(value)) return `${label} contiene caracteres no permitidos.`;
  return undefined;
}
