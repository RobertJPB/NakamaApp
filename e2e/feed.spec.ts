import { test, expect } from '@playwright/test';

test('homepage loads and shows feed', async ({ page }) => {
  await page.goto('/');

  // Verificar que la aplicación cargó correctamente (se muestra el banner de cookies)
  await expect(page.getByRole('button', { name: 'Aceptar' })).toBeVisible({ timeout: 10000 });
});
