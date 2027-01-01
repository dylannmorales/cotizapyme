import { expect, test } from "@playwright/test";

test("el panel se actualiza al crear una cotización y al ganarla, sin recargar", async ({ page, request }) => {
  const created = await request.post("/api/clients", { data: { name: "Cliente Panel" } });
  const clientId = (await created.json()).client.id as string;
  // Asegura que exista al menos una pendiente antes de empezar.
  await request.post("/api/quotes", { data: { clientId, title: "Pendiente previa", amount: 1000 } });
  // Las demás pruebas también crean cotizaciones, así que se compara con el punto de partida.
  const before = await (await request.get("/api/quotes/summary")).json();

  await page.goto("/");
  const panel = page.getByRole("region", { name: "Panel" });
  const pending = panel.getByRole("definition").first();
  await expect(pending).toHaveText(new RegExp(`^${before.pending.count} por`));

  await page.getByText("Nueva cotización").click();
  await page.getByLabel("Cliente", { exact: true }).selectOption({ label: "Cliente Panel" });
  await page.getByLabel("Detalle").fill("Trabajo del panel");
  await page.getByLabel("Monto en pesos").fill("5.000");
  await page.getByRole("button", { name: "Guardar cotización" }).click();
  await expect(pending).toHaveText(new RegExp(`^${before.pending.count + 1} por`));

  await page.getByLabel("Estado de Trabajo del panel").selectOption("Ganada");
  await expect(pending).toHaveText(new RegExp(`^${before.pending.count} por`));
  await expect(panel.getByRole("definition").last()).toContainText(`ganadas: ${before.won + 1}`);
});
