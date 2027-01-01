import { getJson, sendJson } from "../http";

export interface Client {
  id: string;
  name: string;
  email: string | null;
}

export async function listClients(signal: AbortSignal): Promise<Client[]> {
  return (await getJson<{ clients: Client[] }>("/api/clients", signal)).clients;
}

export function createClient(data: { name: string; email: string }) {
  return sendJson<{ client: Client }>("POST", "/api/clients", data);
}
