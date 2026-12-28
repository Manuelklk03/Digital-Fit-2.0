import { expect, test, type Page } from '@playwright/test';

// Navegador sin la marca «entrada vista»: es la primera visita de un dispositivo nuevo.
test.use({ storageState: { cookies: [], origins: [] }, contextOptions: { reducedMotion: 'no-preference' } });

// La CI dibuja sin tarjeta gráfica y saldría la entrada ligera: para probar la 3D se ignora esa condición.
async function forzar3d(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tipo: string, opciones?: object) {
      return original.call(this, tipo, { ...opciones, failIfMajorPerformanceCaveat: false });
    } as typeof original;
  });
}

test('primera visita: la entrada deja el acceso inerte, se salta con Escape y no vuelve a salir', async ({
  page,
}) => {
  // El render por software de la CI es lento: saltar la entrada puede tardar un minuto en terminar de fundirse.
  test.setTimeout(180000);

  await forzar3d(page);
  await page.goto('/login');

  const entrada = page.locator('app-entrada-templo');
  await expect(entrada).toBeVisible({ timeout: 20000 });
  await expect(page.locator('.pagina-login')).toHaveAttribute('inert', '');

  // Con el render por software de la CI el botón nunca llega a «estable» para un clic; Escape es la vía de teclado.
  await expect(page.getByRole('button', { name: 'Ir al acceso' })).toBeVisible();
  await page.keyboard.press('Escape');

  // La escena ya no se retira: se queda detras como fondo del login. Lo que cambia es que el formulario se libera.
  await expect(page.locator('.pagina-login')).not.toHaveAttribute('inert', '', { timeout: 120000 });
  await expect(entrada).toHaveCount(1);
  await expect(page.getByLabel('Nombre de usuario')).toBeFocused();

  // Segunda visita en el mismo dispositivo: directo al formulario, con la opción de repetirla.
  await page.reload();
  await expect(page.getByLabel('Nombre de usuario')).toBeVisible();
  await expect(entrada).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Volver a ver la entrada' })).toBeVisible();
});

test('sin tarjeta gráfica: sale la entrada ligera y deja paso al acceso', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/login');
  await expect(page.locator('app-entrada-ligera .ligera')).toBeVisible();
  await expect(page.locator('app-entrada-ligera')).toHaveCount(0, { timeout: 10000 });
  await expect(page.locator('app-entrada-templo')).toHaveCount(0);
});
