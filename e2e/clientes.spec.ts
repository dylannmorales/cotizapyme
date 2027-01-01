import { expect, test } from "@playwright/test";

test("un cliente nuevo aparece en la lista y sigue ahí al recargar", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Nuevo cliente").click();
  await page.getByLabel("Nombre").fill("Panadería Ñuble");
  await page.getByLabel("Correo").fill("panaderia@example.com");
  await page.getByRole("button", { name: "Guardar cliente" }).click();

  const client = page.getByRole("listitem").filter({ hasText: "Panadería Ñuble" });
  await expect(client).toContainText("panaderia@example.com");
  await page.reload();
  await expect(client).toBeVisible();
});

test("un correo repetido se explica y conserva lo escrito", async ({ page, request }) => {
  const email = "repetido@example.com";
  expect((await request.post("/api/clients", { data: { name: "Primero", email } })).status()).toBe(201);

  await page.goto("/");
  await page.getByText("Nuevo cliente").click();
  await page.getByLabel("Nombre").fill("Segundo");
  await page.getByLabel("Correo").fill(email);
  await page.getByRole("button", { name: "Guardar cliente" }).click();

  await expect(page.getByText("Ya hay un cliente con este correo.")).toBeVisible();
  await expect(page.getByLabel("Nombre")).toHaveValue("Segundo");
  await expect(page.getByRole("listitem").filter({ hasText: "Segundo" })).toHaveCount(0);
});
