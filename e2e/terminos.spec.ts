import { test, expect } from '@playwright/test'

const mockSession = {
  access_token: 'fake-jwt-token-playwright',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  refresh_token: 'fake-refresh-token',
  user: {
    id: 'test-user-id',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'test@nakama.dev',
    user_metadata: {
      username: 'testuser',
      nombre: 'Test User',
    },
  },
}

test.describe('Modal de re-aceptación de Términos y Condiciones', () => {
  test('redirige a /auth cuando no hay sesión y se accede a /configuracion', async ({ page }) => {
    await page.goto('/configuracion')
    await expect(page).toHaveURL(/\/auth/, { timeout: 10000 })
  })

  test('usuario con sesión y necesitaReaceptarTerminos: true muestra el modal de términos y permite aceptarlos', async ({
    page,
  }) => {
    // Inyectar sesión autenticada en localStorage para cualquier entorno de Supabase
    await page.addInitScript(({ sessionStr }) => {
      localStorage.setItem('nakama_cookie_consent', 'accepted')
      localStorage.setItem('sb-test-auth-token', sessionStr)
      localStorage.setItem('sb-xtdxisrwjfjqqssfchvf-auth-token', sessionStr)
    }, { sessionStr: JSON.stringify(mockSession) })

    // Mock de endpoints de auth de Supabase
    await page.route('**/auth/v1/user', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockSession.user),
      })
    })

    // Mock de /api/usuarios/me con necesitaReaceptarTerminos: true
    await page.route('**/api/usuarios/me', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'test-user-id',
          username: 'testuser',
          email: 'test@nakama.dev',
          nombreDisplay: 'Test User',
          role: 'USER',
          esPremium: false,
          perfilPrivado: false,
          resenasPublicas: true,
          listasPublicas: true,
          creadoEn: new Date().toISOString(),
          actualizadoEn: new Date().toISOString(),
          terminosVersion: '2024-v1',
          edadConfirmada: true,
          necesitaReaceptarTerminos: true,
        }),
      })
    })

    let aceptarTerminosLlamado = false
    await page.route('**/api/usuarios/me/aceptar-terminos', (route) => {
      aceptarTerminosLlamado = true
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, version: '2026-v1' }),
      })
    })

    await page.goto('/')

    // Verificar que el modal de reaceptación de términos se renderiza
    const modal = page.getByTestId('reaceptar-terminos-modal')
    await expect(modal).toBeVisible({ timeout: 10000 })
    await expect(modal).toContainText('Actualización de Términos Legales')

    // El botón de aceptar debe estar deshabilitado inicialmente
    const botonAceptar = modal.getByRole('button', { name: /Aceptar y continuar/i })
    await expect(botonAceptar).toBeDisabled()

    // Casillas de verificación
    const checkboxTerminos = modal.locator('input[type="checkbox"]').nth(0)
    const checkboxEdad = modal.locator('input[type="checkbox"]').nth(1)

    // Marcar solo términos: debe seguir deshabilitado
    await checkboxTerminos.check()
    await expect(botonAceptar).toBeDisabled()

    // Marcar edad: ahora debe habilitarse
    await checkboxEdad.check()
    await expect(botonAceptar).toBeEnabled()

    // Enviar aceptación
    await botonAceptar.click()

    // El modal debe desaparecer tras la aceptación exitosa
    await expect(modal).toBeHidden({ timeout: 5000 })
    expect(aceptarTerminosLlamado).toBe(true)
  })

  test('403 TERMINOS_PENDIENTES en una escritura dispara inmediatamente el modal en la UI', async ({
    page,
  }) => {
    // Inyectar sesión con términos inicialmente válidos
    await page.addInitScript(({ sessionStr }) => {
      localStorage.setItem('nakama_cookie_consent', 'accepted')
      localStorage.setItem('sb-test-auth-token', sessionStr)
      localStorage.setItem('sb-xtdxisrwjfjqqssfchvf-auth-token', sessionStr)
    }, { sessionStr: JSON.stringify(mockSession) })

    await page.route('**/auth/v1/user', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockSession.user),
      })
    })

    await page.route('**/api/usuarios/me', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'test-user-id',
          username: 'testuser',
          email: 'test@nakama.dev',
          nombreDisplay: 'Test User',
          role: 'USER',
          esPremium: false,
          perfilPrivado: false,
          resenasPublicas: true,
          listasPublicas: true,
          creadoEn: new Date().toISOString(),
          actualizadoEn: new Date().toISOString(),
          terminosVersion: '2026-v1',
          edadConfirmada: true,
          necesitaReaceptarTerminos: false,
        }),
      })
    })

    // Mock de endpoint de escritura que rechaza con 403 TERMINOS_PENDIENTES
    await page.route('**/api/resenas', (route) => {
      route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'TERMINOS_PENDIENTES',
          mensaje: 'Debes aceptar los términos y condiciones vigentes antes de publicar contenido.',
        }),
      })
    })

    await page.goto('/')

    const modal = page.getByTestId('reaceptar-terminos-modal')
    // Inicialmente no debe verse el modal
    await expect(modal).toBeHidden()

    // Provocamos una petición de escritura usando la instancia de axios de la app
    await page.evaluate(async () => {
      const win = window as unknown as {
        __nakamaApi?: { post: (url: string, data?: unknown) => Promise<unknown> }
      }
      if (win.__nakamaApi) {
        try {
          await win.__nakamaApi.post('/api/resenas', { animeId: '1', calificacion: 5 })
        } catch {
          // Captura esperada del 403
        }
      }
    })

    // El interceptor de axios debe haber actualizado el store y mostrado el modal
    await expect(modal).toBeVisible({ timeout: 5000 })
  })

  test('los enlaces a Términos y Privacidad en el modal apuntan a las rutas correctas', async ({
    page,
  }) => {
    await page.addInitScript(({ sessionStr }) => {
      localStorage.setItem('nakama_cookie_consent', 'accepted')
      localStorage.setItem('sb-test-auth-token', sessionStr)
      localStorage.setItem('sb-xtdxisrwjfjqqssfchvf-auth-token', sessionStr)
    }, { sessionStr: JSON.stringify(mockSession) })

    await page.route('**/auth/v1/user', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockSession.user),
      })
    })

    await page.route('**/api/usuarios/me', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'test-user-id',
          username: 'testuser',
          email: 'test@nakama.dev',
          nombreDisplay: 'Test User',
          necesitaReaceptarTerminos: true,
        }),
      })
    })

    await page.goto('/')
    const modal = page.getByTestId('reaceptar-terminos-modal')
    await expect(modal).toBeVisible({ timeout: 10000 })

    const terminosLink = modal.getByRole('link', { name: /Términos y Condiciones/i })
    const privacidadLink = modal.getByRole('link', { name: /Política de Privacidad/i })

    await expect(terminosLink).toHaveAttribute('href', '/terminos')
    await expect(privacidadLink).toHaveAttribute('href', '/privacidad')
  })
})
