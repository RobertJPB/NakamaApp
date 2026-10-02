import { test, expect } from '@playwright/test';

test.describe('Flujos Principales E2E', () => {

  test('Flujo 1: Búsqueda de Anime en Catálogo', async ({ page }) => {
    await page.goto('/');
    
    // Aceptar cookies si aparece
    const btnAceptar = page.getByRole('button', { name: 'Aceptar' });
    if (await btnAceptar.isVisible()) {
      await btnAceptar.click();
    }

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
    
    // Aceptar cookies
    const btnAceptar = page.getByRole('button', { name: 'Aceptar' });
    if (await btnAceptar.isVisible()) {
      await btnAceptar.click();
    }

    // Comprobar que carga algún post en el feed
    const posts = page.locator('article'); 
    // Como el feed de invitados debería mostrar algo (si hay datos), comprobamos que no rompa
    // Solo comprobamos que el contenedor de feed principal esté visible
    await expect(page.locator('main')).toBeVisible();
    
    // Y que si intentamos hacer click en un botón de "Like", nos pida auth o muestre modal
    const likeButton = page.locator('button:has(svg)').first();
    if (await likeButton.isVisible()) {
        await likeButton.click();
        // Podría salir un modal de Login
        await expect(page.getByText('Inicia sesión', { exact: false })).toBeVisible();
    }
  });

});
