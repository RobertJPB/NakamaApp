import { test, expect } from '@playwright/test'

test.describe('Flujo de Registro de Usuario y Términos', () => {
  test('la página /auth carga y permite alternar entre Iniciar sesión y Registrarse', async ({
    page,
  }) => {
    await page.goto('/auth')

    // Verificar botones de alternancia
    const btnLogin = page.getByRole('button', { name: 'Iniciar sesión' })
    const btnRegistro = page.getByRole('button', { name: 'Registrarse' })

    await expect(btnLogin).toBeVisible()
    await expect(btnRegistro).toBeVisible()

    // Conmutar a registro
    await btnRegistro.click()

    // Los campos de registro deben estar visibles
    await expect(page.getByPlaceholder('Nombre completo')).toBeVisible()
    await expect(page.getByPlaceholder('Username', { exact: true })).toBeVisible()
    await expect(page.getByPlaceholder('Correo electrónico')).toBeVisible()
    await expect(page.getByPlaceholder('Contraseña')).toBeVisible()

    // Los checkboxes legales deben estar en el DOM
    await expect(page.locator('#terminos')).toBeVisible()
    await expect(page.locator('#edad-confirmada')).toBeVisible()
  })

  test('el formulario de registro valida la aceptación de Términos y Condiciones', async ({
    page,
  }) => {
    await page.goto('/auth')
    await page.getByRole('button', { name: 'Registrarse' }).click()

    await page.getByPlaceholder('Nombre completo').fill('Test User')
    await page.getByPlaceholder('Username', { exact: true }).fill('test_user')
    await page.getByPlaceholder('Correo electrónico').fill('test@nakama.dev')
    await page.getByPlaceholder('Contraseña').fill('Password123!')

    // Sin marcar ningún checkbox, intentar enviar
    await page.getByRole('button', { name: 'Crear cuenta' }).click()

    // Debe mostrar error de términos
    await expect(
      page.getByText('Debes aceptar los Términos y Condiciones y la Política de Privacidad')
    ).toBeVisible()
  })

  test('el formulario de registro valida la confirmación de edad mínima obligatoria', async ({
    page,
  }) => {
    await page.goto('/auth')
    await page.getByRole('button', { name: 'Registrarse' }).click()

    await page.getByPlaceholder('Nombre completo').fill('Test User')
    await page.getByPlaceholder('Username', { exact: true }).fill('test_user')
    await page.getByPlaceholder('Correo electrónico').fill('test@nakama.dev')
    await page.getByPlaceholder('Contraseña').fill('Password123!')

    // Marcar solo términos, dejando edad sin marcar
    await page.locator('#terminos').check()
    await page.getByRole('button', { name: 'Crear cuenta' }).click()

    // Debe mostrar error de edad
    await expect(
      page.getByText('Debes confirmar que tienes 13 años o más para registrarte')
    ).toBeVisible()
  })

  test('un usuario se registra exitosamente al completar todos los datos y aceptar términos', async ({
    page,
  }) => {
    let signupPayload: unknown = null
    await page.route('**/auth/v1/signup*', (route) => {
      signupPayload = route.request().postDataJSON()
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'new-user-id',
          aud: 'authenticated',
          role: 'authenticated',
          email: 'nuevo@nakama.dev',
          user_metadata: {
            username: 'nuevo_otaku',
            nombre: 'Nuevo Nakama',
            edad_confirmada: true,
          },
        }),
      })
    })

    await page.goto('/auth')
    await page.getByRole('button', { name: 'Registrarse' }).click()

    await page.getByPlaceholder('Nombre completo').fill('Nuevo Nakama')
    await page.getByPlaceholder('Username', { exact: true }).fill('nuevo_otaku')
    await page.getByPlaceholder('Correo electrónico').fill('nuevo@nakama.dev')
    await page.getByPlaceholder('Contraseña').fill('Segura123!')

    await page.locator('#terminos').check()
    await page.locator('#edad-confirmada').check()

    await page.getByRole('button', { name: 'Crear cuenta' }).click()

    // Debe mostrar aviso de éxito o volver al modo login
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible({ timeout: 10000 })
    expect(signupPayload).not.toBeNull()
  })

  test('un usuario sin autenticar que intenta acceder a una ruta protegida es redirigido a /auth', async ({
    page,
  }) => {
    await page.goto('/feed')
    await expect(page).toHaveURL(/\/auth/, { timeout: 10000 })
  })
})
