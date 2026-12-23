import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL || 'http://localhost:4200';

// Los flujos de la suite parten como un usuario que ya vio la entrada 3D del acceso (si no, el formulario queda
// inerte hasta que termina). La propia entrada se prueba en 07-entrada.spec.ts con un navegador sin esa marca.
const entradaYaVista = {
  cookies: [],
  origins: [
    { origin: new URL(baseURL).origin, localStorage: [
        { name: 'df_entrada_vista', value: '1' },
        // El recorrido guiado no sale solo; se prueba a propósito en 05-cinco-vistas.
        { name: 'digitalfit_recorrido_v1', value: 'hecho' },
        { name: 'digitalfit_cookies', value: '1' },
      ] },
  ],
};

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 30000,
  expect: {
    timeout: 7000,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    baseURL,
    storageState: entradaYaVista,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
