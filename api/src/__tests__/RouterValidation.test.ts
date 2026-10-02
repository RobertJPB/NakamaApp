import { describe, it, expect } from 'vitest'
import app from '../presentation/app'
import listEndpoints from 'express-list-endpoints'

describe('Router Validation', () => {
  it('todas las rutas de escritura deben tener validación de esquema', () => {
    const endpoints = listEndpoints(app)

    const excepciones: string[] = [
      '/api/pagos/webhook',
      '/api/usuarios/me',
      '/api/usuarios/:id/seguir',
      '/api/usuarios/dispositivos',
      '/api/biblioteca/columnas',
      '/api/biblioteca/aceptar',
      '/api/biblioteca-manga/:mangaId/favorito',
      '/api/resenas/personaje/:personajeId',
      '/api/resenas/:id/like',
      '/api/comunidades',
      '/api/comunidades/votar-encuesta',
      '/api/colecciones/:id',
      '/api/colecciones/:id/animes/:animeId',
      '/api/feed',
      '/api/feed/:tipo/:id',
      '/api/feed/:tipo/:id/like',
      '/api/feed/:tipo/:id/comentarios',
      '/api/feed/:tipo/:id/comentarios/:comentarioId',
      '/api/notificaciones/leer-todo',
      '/api/notificaciones/:id/leer',
      '/api/plantillas',
      '/api/plantillas/:id',
      '/api/reportes/:id',
      '/api/pagos/checkout',
      '/api/recordatorios/toggle',
      '/api/admin/merchandising',
    ]
    const rutasEscritura = endpoints.filter((ep) =>
      ep.methods.some((m) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(m))
    )

    const rutasSinValidacion = rutasEscritura.filter((ep) => {
      // Ignorar excepciones explícitas
      if (excepciones.includes(ep.path)) return false

      // 'validate' (nuestro middleware de validación zod) o algo que sugiera validación
      const tieneMiddlewareValidacion = ep.middlewares.some(
        (mw) =>
          mw.includes('validate') ||
          mw.includes('validador') ||
          mw.includes('validator') ||
          mw === 'uploadMiddleware'
      )

      return !tieneMiddlewareValidacion
    })

    if (rutasSinValidacion.length > 0) {
      console.log('Rutas sin validación:', rutasSinValidacion)
    }

    expect(
      rutasSinValidacion.length,
      `Hay ${rutasSinValidacion.length} rutas de escritura sin validar. Usa validate() en las rutas o añádelas a las excepciones si no requieren payload.`
    ).toBe(0)
  })

  it('no debe haber esquemas con z.any() (validacion real)', async () => {
    // Usamos glob o fs para leer los schemas/routes y fallar si hay z.any()
    const fs = await import('fs')
    const path = await import('path')
    const baseDir = path.join(__dirname, '../presentation')
    let found = false
    const walk = (dir: string) => {
      const files = fs.readdirSync(dir)
      for (const f of files) {
        const full = path.join(dir, f)
        if (fs.statSync(full).isDirectory()) walk(full)
        else if (f.endsWith('.ts') && f !== 'validate.middleware.ts') {
          const content = fs.readFileSync(full, 'utf8')
          if (content.includes('z.any()')) found = true
        }
      }
    }
    walk(baseDir)
    expect(found).toBe(false)
  })
})
