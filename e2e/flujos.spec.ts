import { test, expect } from '@playwright/test';

test.describe('Flujos Principales E2E', () => {

  test('Flujo 1: Búsqueda de Anime en Catálogo', async ({ page }) => {
    await page.goto('/');
    
    // Aceptar cookies
    const btnAceptar = page.getByRole('button', { name: 'Aceptar' });
    await expect(btnAceptar).toBeVisible({ timeout: 30000 });
    await btnAceptar.click();

    // Navegar a Catálogo
    await page.getByLabel('Descubrir').click();
    await expect(page).toHaveURL(/.*\/descubrir/);

    // Escribir en la barra de búsqueda (asumiendo que hay un input type search)
    const searchInput = page.getByPlaceholder('Buscar anime, manga o usuario...');
    if (await searchInput.isVisible()) {
        await searchInput.fill('Naruto');
        await searchInput.press('Enter');

        // Esperar resultados
        await expect(page.locator('text=Naruto')).toBeVisible({ timeout: 15000 });
    }
  });

  test('Flujo 2: Interacción con el Feed (Sin Auth)', async ({ page }) => {
    await page.goto('/feed');
    
    // Al navegar a /feed sin estar autenticado, debe redirigir a /auth
    await expect(page).toHaveURL(/.*\/auth/);
    await expect(page.getByRole('heading', { name: 'Iniciando sesión...' }).or(page.getByText('Continuar con Google'))).toBeVisible();
  });

});
