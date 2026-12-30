import { createHash } from "node:crypto";
import { Page, expect } from "@playwright/test";

/**
 * Inicia sesión a través de la interfaz de usuario.
 */
export async function loginViaUI(
  page: Page,
  username: string,
  password: string,
): Promise<void> {
  await page.goto("/login");
  await expect(page.getByLabel("Nombre de usuario")).toBeVisible();

  await page.getByLabel("Nombre de usuario").fill(username);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();

  // Esperar a que la sesión esté establecida (botón Salir visible en el header)
  await expect(
    page.getByRole("banner").getByRole("button", { name: "Salir" }),
  ).toBeVisible({ timeout: 10000 });
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 10000 });
}

/**
 * Crea una cuenta nueva por la API y entra con ella: no hay cuentas de prueba sembradas.
 */
export async function registrarYEntrar(page: Page): Promise<string> {
  const username = `e2e_${Date.now()}`;
  const password = "Password123!";
  await page.request.get("/api/auth/me");
  const token = (await page.context().cookies()).find((c) => c.name === "XSRF-TOKEN")!.value;
  const reto = await (await page.request.get("/api/auth/reto")).json();
  let n = 0;
  while (
    createHash("sha256").update(`${reto.reto}:${n}`).digest().readUInt32BE(0) >>> (32 - reto.bits)
  )
    n++;
  const captcha = `${reto.reto}:${reto.firma}:${n}`;
  const respuesta = await page.request.post("/api/auth/registro", {
    headers: { "X-XSRF-TOKEN": token },
    data: { username, email: `${username}@digitalfit.local`, password, captcha, aceptaTerminos: true },
  });
  expect(respuesta.status()).toBe(201);
  // El alta ya deja la sesión abierta.
  await page.goto("/dashboard");
  await expect(
    page.getByRole("banner").getByRole("button", { name: "Salir" }),
  ).toBeVisible({ timeout: 10000 });
  return username;
}

/**
 * Cierra la sesión activa a través de la interfaz de usuario.
 */
export async function logoutViaUI(page: Page): Promise<void> {
  const botonSalir = page
    .getByRole("banner")
    .getByRole("button", { name: "Salir" });
  if (await botonSalir.isVisible()) {
    await botonSalir.click();
    // Cerrar sesión lleva al acceso, que no tiene cabecera: se comprueba el formulario.
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
    await expect(page.getByLabel("Nombre de usuario")).toBeVisible({
      timeout: 10000,
    });
  }
}
