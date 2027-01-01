export type FieldErrors = Record<string, string | undefined>;

export type SaveResult<T> = { ok: true; data: T } | { ok: false; fields: FieldErrors };

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`La API respondió ${res.status}`);
  return (await res.json()) as T;
}

/** Devuelve los errores por campo. Lanza una excepción ante cualquier otra falla. */
export async function sendJson<T>(method: "POST" | "PATCH", url: string, body: object): Promise<SaveResult<T>> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) return { ok: true, data: (await res.json()) as T };
  if (res.status === 400 || res.status === 409) {
    const { fields } = (await res.json()) as { fields?: FieldErrors };
    if (fields) return { ok: false, fields };
  }
  throw new Error(`La API respondió ${res.status}`);
}
