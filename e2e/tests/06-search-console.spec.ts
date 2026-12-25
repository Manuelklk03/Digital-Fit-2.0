import { test, expect } from "@playwright/test";

// Google deja de dar por verificada la web si la etiqueta desaparece.
test("la página principal conserva la verificación de Search Console", async ({ request }) => {
  const html = await (await request.get("/")).text();
  expect(html).toContain('name="google-site-verification"');
});
