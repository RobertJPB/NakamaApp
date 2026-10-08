import { test, expect } from '@playwright/test';

test('navegación básica por la aplicación', async ({ page }) => {
  await page.goto('/');

  // Verificar que la aplicación cargó correctamente (se muestra el banner de cookies)
  const btnAceptar = page.getByRole('button', { name: 'Aceptar' });
  await expect(btnAceptar).toBeVisible({ timeout: 30000 });
  await btnAceptar.click();

  // Navegar a descubrir (Catálogo)
  await page.getByLabel('Descubrir').click();
  await expect(page).toHaveURL(/.*\/descubrir/);
  await expect(page.getByRole('heading', { name: 'Recomendado para ti', exact: false })).toBeVisible({ timeout: 15000 });
});
