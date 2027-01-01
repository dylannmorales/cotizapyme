import { expect, test } from "@playwright/test";

test("la página inicial confirma que web, API y base de datos están conectadas", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "CotizaPyme" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Sistema disponible");
});
