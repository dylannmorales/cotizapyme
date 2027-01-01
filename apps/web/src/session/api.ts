import { getJson, sendJson } from "../http";

export interface User {
  id: string;
  email: string;
}

export async function getUser(signal: AbortSignal): Promise<User | null> {
  return (await getJson<{ user: User | null }>("/api/session", signal)).user;
}

export function login(data: { email: string; password: string }) {
  return sendJson<{ user: User }>("POST", "/api/session", data);
}

export function logout() {
  return sendJson<undefined>("DELETE", "/api/session");
}
