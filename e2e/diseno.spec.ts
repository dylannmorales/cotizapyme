import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SIZES = [
  { name: "teléfono", width: 320, height: 640 },
  { name: "escritorio", width: 1280, height: 800 },
];

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(", ")}`)).toEqual([]);
}

async function expectNoSidewaysScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
}

/** Devuelve los controles visibles más bajos que lo cómodo para tocar con el dedo. */
async function smallControls(page: Page): Promise<string[]> {
  const controls = await page.locator("button:visible, input:visible, select:visible, summary:visible").all();
  const small: string[] = [];
  for (const control of controls) {
    const box = await control.boundingBox();
    if (!box || box.height < 44) small.push(await control.evaluate((element) => element.outerHTML));
  }
  return small;
}

test.describe("página de trabajo", () => {
  test.beforeAll(async ({ request }) => {
    const existing = (await (await request.get("/api/clients")).json()).clients as { name: string }[];
    const name = "N".repeat(120);
    if (existing.some((client) => client.name === name)) return;
    const email = `${"c".repeat(200)}@example.com`;
    const client = await request.post("/api/clients", { data: { name, email } });
    const clientId = (await client.json()).client.id as string;
    for (const status of ["sent", "answered", "won", "lost"]) {
      const quote = await request.post("/api/quotes", {
        data: { clientId, title: "D".repeat(160), amount: 999_999_999_999 },
      });
      await request.patch(`/api/quotes/${(await quote.json()).quote.id}`, { data: { status } });
    }
  });

  for (const { name, ...viewport } of SIZES) {
    test(`soporta textos largos y errores en ${name}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expect(page.getByText("999.999.999.999").first()).toBeVisible();

      await page.getByText("Nueva cotización").click();
      await page.getByRole("button", { name: "Guardar cotización" }).click();
      await page.getByText("Nuevo cliente").click();
      await page.getByRole("button", { name: "Guardar cliente" }).click();
      await expect(page.getByText("Escribe un monto en pesos", { exact: false })).toBeVisible();
      await expect(page.getByText("Escribe el nombre del cliente.")).toBeVisible();

      await expectNoSidewaysScroll(page);
      expect(await smallControls(page)).toEqual([]);
      await expectAccessible(page);
    });
  }
});

test.describe("ingreso", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const { name, ...viewport } of SIZES) {
    test(`es accesible en ${name}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await page.getByRole("button", { name: "Entrar" }).click();
      await expect(page.getByText("Escribe tu correo y tu contraseña.")).toBeVisible();

      await expectNoSidewaysScroll(page);
      expect(await smallControls(page)).toEqual([]);
      await expectAccessible(page);
    });
  }
});
