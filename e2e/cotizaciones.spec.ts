import { expect, test } from "@playwright/test";

test("se cotiza a un cliente nuevo y el estado sigue ahí al recargar", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Nuevo cliente").click();
  await page.getByLabel("Nombre").fill("Taller Maipo");
  await page.getByRole("button", { name: "Guardar cliente" }).click();

  // El cliente recién creado se puede elegir sin recargar la página.
  await page.getByText("Nueva cotización").click();
  await page.getByLabel("Cliente", { exact: true }).selectOption({ label: "Taller Maipo" });
  await page.getByLabel("Detalle").fill("Mantención anual");
  await page.getByLabel("Monto en pesos").fill("1.250.000");
  await page.getByRole("button", { name: "Guardar cotización" }).click();

  const quotes = page.getByRole("region", { name: "Cotizaciones" });
  const quote = quotes.getByRole("listitem").filter({ hasText: "Mantención anual" });
  const status = quote.getByLabel("Estado de Mantención anual");
  await expect(quote).toContainText("Taller Maipo");
  await expect(quote).toContainText("1.250.000");
  await expect(status).toHaveValue("sent");

  const saved = page.waitForResponse((res) => res.request().method() === "PATCH" && res.ok());
  await status.selectOption("Ganada");
  await saved;
  await page.reload();
  await expect(status).toHaveValue("won");
});

test("un monto ambiguo se explica y no se guarda", async ({ page, request }) => {
  await request.post("/api/clients", { data: { name: "Cliente Ambiguo" } });
  await page.goto("/");
  await page.getByText("Nueva cotización").click();
  await page.getByLabel("Cliente", { exact: true }).selectOption({ label: "Cliente Ambiguo" });
  await page.getByLabel("Detalle").fill("Trabajo ambiguo");
  await page.getByLabel("Monto en pesos").fill("1500.50");
  await page.getByRole("button", { name: "Guardar cotización" }).click();

  await expect(page.getByText(/Escribe un monto en pesos/)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Trabajo ambiguo" })).toHaveCount(0);
});
