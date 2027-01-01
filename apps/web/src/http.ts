export type FieldErrors = Record<string, string | undefined>;

export type SaveResult<T> = { ok: true; data: T } | { ok: false; fields: FieldErrors };

const SESSION_EXPIRED = "session-expired";

/** Avisa cuando la API rechaza una petición por falta de sesión. Devuelve cómo dejar de escuchar. */
export function onSessionExpired(listener: () => void): () => void {
  window.addEventListener(SESSION_EXPIRED, listener);
  return () => window.removeEventListener(SESSION_EXPIRED, listener);
}

function toError(res: Response): Error {
  if (res.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED));
  return new Error(`La API respondió ${res.status}`);
}

// Rechazos que la API puede explicar por campo.
const EXPLAINED = [400, 401, 409, 429];

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw toError(res);
  return (await res.json()) as T;
}

/** Devuelve los errores por campo. Lanza una excepción ante cualquier otra falla. */
export async function sendJson<T>(
  method: "POST" | "PATCH" | "DELETE",
  url: string,
  body?: object,
): Promise<SaveResult<T>> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.status === 204) return { ok: true, data: undefined as T };
  if (res.ok) return { ok: true, data: (await res.json()) as T };
  if (EXPLAINED.includes(res.status)) {
    const { fields } = (await res.json()) as { fields?: FieldErrors };
    if (fields) return { ok: false, fields };
  }
  throw toError(res);
}
