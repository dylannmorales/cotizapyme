import { expect, test } from "@playwright/test";
import { user } from "./user.js";

test.use({ storageState: { cookies: [], origins: [] } });

test("se entra, la sesión sigue al recargar y al cerrarla deja de servir", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Clientes" })).toHaveCount(0);
  await page.getByLabel("Correo").fill(user.email);
  await page.getByLabel("Contraseña").fill(user.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("region", { name: "Clientes" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("region", { name: "Clientes" })).toBeVisible();

  const cookies = await context.cookies();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByLabel("Contraseña")).toBeVisible();

  // Aunque alguien hubiera copiado la cookie, el servidor ya no la acepta.
  await context.addCookies(cookies);
  expect((await context.request.get("/api/clients")).status()).toBe(401);
});

test("una contraseña incorrecta se explica", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Correo").fill(user.email);
  await page.getByLabel("Contraseña").fill("incorrecta");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("El correo o la contraseña no son correctos.")).toBeVisible();
});

test("si la sesión se pierde mientras se usa la página, vuelve al ingreso", async ({ page, context }) => {
  await context.request.post("/api/session", { data: user });
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Clientes" })).toBeVisible();
  await context.clearCookies();
  await page.getByText("Nuevo cliente").click();
  await page.getByLabel("Nombre").fill("Cliente sin sesión");
  await page.getByRole("button", { name: "Guardar cliente" }).click();
  await expect(page.getByLabel("Contraseña")).toBeVisible();
});
