import { expect, test } from '@playwright/test';

// Navegador sin la marca «entrada vista»: es la primera visita de un dispositivo nuevo.
test.use({ storageState: { cookies: [], origins: [] } });

test('primera visita: la entrada deja el acceso inerte, se salta con el botón y no vuelve a salir', async ({
  page,
}) => {
  test.setTimeout(60000);

  await page.goto('/login');

  const entrada = page.locator('app-entrada-templo');
  await expect(entrada).toBeVisible({ timeout: 20000 });
  await expect(page.locator('.pagina-login')).toHaveAttribute('inert', '');

  await page.getByRole('button', { name: 'Ir al acceso' }).click();

  await expect(entrada).toHaveCount(0, { timeout: 10000 });
  await expect(page.locator('.pagina-login')).not.toHaveAttribute('inert', '');
  await expect(page.getByLabel('Nombre de usuario')).toBeFocused();

  // Segunda visita en el mismo dispositivo: directo al formulario, con la opción de repetirla.
  await page.reload();
  await expect(page.getByLabel('Nombre de usuario')).toBeVisible();
  await expect(entrada).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Volver a ver la entrada' })).toBeVisible();
});
