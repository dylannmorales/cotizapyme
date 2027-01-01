import { expect, test } from "@playwright/test";
import { SESSION_FILE, user } from "./user.js";

// Las demás pruebas parten con esta sesión, sin repetir el ingreso.
test("iniciar sesión", async ({ request }) => {
  expect((await request.post("/api/session", { data: user })).status()).toBe(200);
  await request.storageState({ path: SESSION_FILE });
});
