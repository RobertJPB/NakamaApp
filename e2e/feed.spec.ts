import { test, expect } from '@playwright/test';

test('homepage loads and shows feed', async ({ page }) => {
  await page.goto('/');

  // Asumiendo que la página principal tiene un texto de bienvenida o el feed
  await expect(page.getByText('Actividad reciente')).toBeVisible();
});
