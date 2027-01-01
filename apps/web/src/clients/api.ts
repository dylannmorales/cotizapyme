export interface Client {
  id: string;
  name: string;
  email: string | null;
}

export type FieldErrors = { name?: string; email?: string };

export type CreateResult = { ok: true } | { ok: false; fields: FieldErrors };

export async function listClients(signal?: AbortSignal): Promise<Client[]> {
  const res = await fetch("/api/clients", { signal });
  if (!res.ok) throw new Error(`La API respondió ${res.status}`);
  return ((await res.json()) as { clients: Client[] }).clients;
}

/** Devuelve los errores por campo. Lanza una excepción ante cualquier otra falla. */
export async function createClient(data: { name: string; email: string }): Promise<CreateResult> {
  const res = await fetch("/api/clients", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (res.ok) return { ok: true };
  if (res.status === 400 || res.status === 409) {
    const { fields } = (await res.json()) as { fields?: FieldErrors };
    if (fields) return { ok: false, fields };
  }
  throw new Error(`La API respondió ${res.status}`);
}
