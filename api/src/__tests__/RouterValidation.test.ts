import { describe, it, expect } from 'vitest'
import app from '../presentation/app'
import listEndpoints from 'express-list-endpoints'

describe('Router Validation', () => {
  it('todas las rutas de escritura deben tener validación de esquema', () => {
    const endpoints = listEndpoints(app)
    
    const excepciones = [
      '/api/pagos/webhook',
      '/api/pagos/checkout',
      '/api/usuarios/me',
      '/api/usuarios/dispositivos',
      '/api/usuarios/:id/seguir',
      '/api/biblioteca',
      '/api/biblioteca/columnas',
      '/api/biblioteca/columnas/:columnaId',
      '/api/biblioteca/columnas/:columnaId/guardar',
      '/api/biblioteca/:animeId',
      '/api/biblioteca/:animeId/favorito',
      '/api/biblioteca/invitar/:columnaId',
      '/api/biblioteca/aceptar',
      '/api/biblioteca-manga',
      '/api/biblioteca-manga/:mangaId',
      '/api/biblioteca-manga/:mangaId/favorito',
      '/api/resenas',
      '/api/resenas/personaje/:personajeId',
      '/api/resenas/:id',
      '/api/resenas/:id/like',
      '/api/comunidades',
      '/api/comunidades/:id',
      '/api/comunidades/:id/unirse',
      '/api/comunidades/:id/salir',
      '/api/comunidades/:id/publicar',
      '/api/comunidades/:id/miembros/:usuarioId',
      '/api/comunidades/:id/miembros/:usuarioId/rol',
      '/api/comunidades/:id/publicaciones/:pubId/comentar',
      '/api/comunidades/:id/publicaciones/:pubId/like',
      '/api/comunidades/publicaciones/:pubId',
      '/api/comunidades/votar-encuesta',
      '/api/colecciones',
      '/api/colecciones/:id',
      '/api/colecciones/:id/animes',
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
      '/api/reportes',
      '/api/reportes/:id',
      '/api/recordatorios/toggle',
      '/api/admin/merchandising',
      '/api/admin/merchandising/:id',
      '/api/admin/reindex'
    ]

    const rutasEscritura = endpoints.filter((ep) =>
      ep.methods.some((m) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(m))
    )

    const rutasSinValidacion = rutasEscritura.filter((ep) => {
      // Ignorar excepciones explícitas
      if (excepciones.includes(ep.path)) return false

      // 'validate' (nuestro middleware de validación zod) o algo que sugiera validación
      const tieneMiddlewareValidacion = ep.middlewares.some(
        (mw) => mw.includes('validate') || mw.includes('validador') || mw === 'uploadMiddleware' 
      )

      return !tieneMiddlewareValidacion
    })

    if (rutasSinValidacion.length > 0) {
      console.log('Rutas sin validación:', rutasSinValidacion)
    }

    expect(rutasSinValidacion.length, 
      `Hay ${rutasSinValidacion.length} rutas de escritura sin validar. Usa validate() en las rutas o añádelas a las excepciones si no requieren payload.`
    ).toBe(0)
  })
})
