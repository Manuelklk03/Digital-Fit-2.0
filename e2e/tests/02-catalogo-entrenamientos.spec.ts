import { test, expect } from "@playwright/test";
import { registrarYEntrar } from "./helpers/auth.js";
import { abrirNavegacionSiColapsada } from "./helpers/navigation.js";

test.describe("Catálogo y Mis Entrenamientos", () => {
  test("navegar por el catálogo base, añadir rutina a mis entrenamientos y eliminarla", async ({
    page,
  }) => {
    // 1. Crear una cuenta e iniciar sesión
    await registrarYEntrar(page);

    // 2. Navegar al catálogo de entrenamientos base
    await page.goto("/entrenamientos");
    await expect(
      page.getByRole("heading", { name: "Entrenamientos base", level: 1 }),
    ).toBeVisible({ timeout: 10000 });

    // El detalle de una rutina base lista sus ejercicios (datos de la migración V18).
    await page.getByRole("link", { name: "Full Body Principiante" }).click();
    await expect(
      page.getByRole("heading", { name: "Ejercicios", level: 2 }),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("main").getByText("3 × 12")).toBeVisible();
    await page.goto("/entrenamientos");

    // 3. Verificar que existen tarjetas de entrenamiento en el catálogo
    const primerBotonAnadir = page
      .getByRole("button", { name: "Añadir a mis entrenamientos" })
      .first();
    await expect(primerBotonAnadir).toBeVisible({ timeout: 10000 });

    // 4. Añadir el primer entrenamiento del catálogo a mis entrenamientos
    await primerBotonAnadir.click();
    await expect(page.getByText("Añadido a tus entrenamientos.")).toBeVisible({
      timeout: 10000,
    });

    // 5. Entrar desde la vista principal de entrenamiento a las rutinas propias
    await abrirNavegacionSiColapsada(page);
    await page
      .getByRole("banner")
      .getByRole("link", { name: "Entrenar" })
      .click();
    await page
      .getByRole("main")
      .getByRole("link", { name: /Mis entrenamientos/ })
      .click();
    await expect(page).toHaveURL(/.*\/mis-entrenamientos/, { timeout: 10000 });
    await expect(
      page.getByRole("heading", { name: "Mis entrenamientos", level: 1 }),
    ).toBeVisible();

    // La rutina copiada se puede editar y el cambio queda guardado.
    await page.getByRole("main").locator("app-tarjeta-entrenamiento a").first().click();
    await page.getByRole("button", { name: "Editar ejercicios" }).click();
    await page.getByLabel("Añadir un ejercicio").fill("flexiones");
    await page.locator("app-editor-ejercicios .resultado").first().click();
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText("Ejercicios guardados.")).toBeVisible({ timeout: 10000 });
    await page.reload();
    await expect(page.locator("app-ejercicios-rutina li").first()).toBeVisible();
    await page.goto("/mis-entrenamientos");

    // 6. Verificar que aparece al menos un botón de borrar en mis entrenamientos
    const primerBotonBorrar = page
      .getByRole("button", { name: "Borrar" })
      .first();
    await expect(primerBotonBorrar).toBeVisible({ timeout: 10000 });

    // 7. Preparar el manejador del diálogo nativo confirm() antes de hacer clic en Borrar
    page.once("dialog", async (dialog) => {
      expect(dialog.type()).toBe("confirm");
      await dialog.accept();
    });

    // 8. Hacer clic en Borrar y confirmar la eliminación
    await primerBotonBorrar.click();
    await expect(page.getByText("Entrenamiento borrado.")).toBeVisible({
      timeout: 10000,
    });
  });
});
