import { describe, it, expect, vi } from 'vitest'

vi.mock('../infrastructure/database/prisma/client', () => ({
  prisma: {},
  getPrismaClient: () => ({}),
  prismaTxStorage: { getStore: () => null, run: (_t: unknown, fn: () => unknown) => fn() },
}))

import app from '../presentation/app'
import listEndpoints from 'express-list-endpoints'

describe('Router Validation', () => {
  it('todas las rutas de escritura deben tener validación de esquema', () => {
    const endpoints = listEndpoints(app)

    // Rutas con GET y POST/PUT/DELETE en la misma URL donde express-list-endpoints hereda los middlewares de GET
    const excepciones: string[] = [
      '/api/usuarios/me',
      '/api/comunidades',
      '/api/feed',
      '/api/plantillas',
      '/api/admin/merchandising',
      '/api/admin/kill-switches',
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

  it('no debe haber esquemas con z.any(), z.unknown() o .passthrough() (validacion estricta)', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const baseDir = path.join(__dirname, '../presentation')
    let foundAny = false
    let foundUnknown = false
    let foundPassthrough = false
    const walk = (dir: string) => {
      const files = fs.readdirSync(dir)
      for (const f of files) {
        const full = path.join(dir, f)
        if (fs.statSync(full).isDirectory()) walk(full)
        else if (f.endsWith('.ts') && f !== 'validate.middleware.ts') {
          const content = fs.readFileSync(full, 'utf8')
          if (content.includes('z.any()')) foundAny = true
          if (content.includes('z.unknown()')) foundUnknown = true
          if (content.includes('.passthrough()')) foundPassthrough = true
        }
      }
    }
    walk(baseDir)
    expect(foundAny, 'Se encontró z.any() en la capa de presentación').toBe(false)
    expect(foundUnknown, 'Se encontró z.unknown() en la capa de presentación').toBe(false)
    expect(foundPassthrough, 'Se encontró .passthrough() en los esquemas').toBe(false)
  })

  it('crearResenaPersonajeSchema debe requerir campos obligatorios, validar rangos y prohibir passthrough', async () => {
    const { crearResenaPersonajeSchema } = await import('../presentation/validations/schemas')

    // Debe fallar sin calificacion ni contenido
    const invalidEmpty = crearResenaPersonajeSchema.safeParse({})
    expect(invalidEmpty.success).toBe(false)

    // Debe fallar con calificacion fuera de rango (< 1 o > 10)
    const invalidRatingLow = crearResenaPersonajeSchema.safeParse({
      calificacion: 0,
      contenido: 'Test',
    })
    expect(invalidRatingLow.success).toBe(false)

    const invalidRatingHigh = crearResenaPersonajeSchema.safeParse({
      calificacion: 11,
      contenido: 'Test',
    })
    expect(invalidRatingHigh.success).toBe(false)

    // Debe fallar con contenido que excede el limite de 3000 caracteres
    const invalidContentLong = crearResenaPersonajeSchema.safeParse({
      calificacion: 5,
      contenido: 'a'.repeat(3001),
    })
    expect(invalidContentLong.success).toBe(false)

    // Debe pasar con payload valido
    const valid = crearResenaPersonajeSchema.safeParse({
      calificacion: 8,
      contenido: 'Gran personaje',
    })
    expect(valid.success).toBe(true)

    // Si se parsea un payload valido, no debe mantener campos extra no declarados (strips any keys by default in Zod)
    const parsed = crearResenaPersonajeSchema.parse({
      calificacion: 8,
      contenido: 'OK',
      extraField: 'hacker',
    }) as Record<string, unknown>
    expect(parsed.extraField).toBeUndefined()
  })

  it('los esquemas de consulta y parámetros para logro, manga, merchandising, noticias, ranking y recomendacion deben validar estrictamente', async () => {
    const {
      paramsLogroUsuarioSchema,
      buscarMangaQuerySchema,
      paramsMangaDetalleSchema,
      searchMerchandisingQuerySchema,
      allMerchandisingQuerySchema,
      mangasPorAnimeQuerySchema,
      noticiasQuerySchema,
      noticiasProxyImageQuerySchema,
      rankingQuerySchema,
      paramsRecomendacionUsuarioSchema,
    } = await import('../presentation/validations/schemas')

    // logro
    expect(paramsLogroUsuarioSchema.safeParse({ id: '' }).success).toBe(false)
    expect(paramsLogroUsuarioSchema.safeParse({ id: 'user-123' }).success).toBe(true)

    // manga
    expect(buscarMangaQuerySchema.safeParse({ page: 0 }).success).toBe(false)
    expect(buscarMangaQuerySchema.safeParse({ busqueda: 'naruto', page: 2 }).success).toBe(true)
    expect(paramsMangaDetalleSchema.safeParse({ externalId: '' }).success).toBe(false)
    expect(paramsMangaDetalleSchema.safeParse({ externalId: '123' }).success).toBe(true)

    // merchandising
    expect(searchMerchandisingQuerySchema.safeParse({ limit: 0 }).success).toBe(false)
    expect(searchMerchandisingQuerySchema.safeParse({ limit: 150 }).success).toBe(false)
    expect(searchMerchandisingQuerySchema.safeParse({ q: 'one piece', limit: 20 }).success).toBe(
      true
    )
    expect(allMerchandisingQuerySchema.safeParse({ page: -1 }).success).toBe(false)
    expect(allMerchandisingQuerySchema.safeParse({ limit: 50 }).success).toBe(true)
    expect(mangasPorAnimeQuerySchema.safeParse({ anime: '' }).success).toBe(false)
    expect(mangasPorAnimeQuerySchema.safeParse({ anime: 'Bleach' }).success).toBe(true)

    // noticias
    expect(noticiasQuerySchema.safeParse({ limit: 100 }).success).toBe(false)
    expect(noticiasQuerySchema.safeParse({ limit: 10 }).success).toBe(true)
    expect(noticiasProxyImageQuerySchema.safeParse({ url: 'javascript:alert(1)' }).success).toBe(
      false
    )
    expect(
      noticiasProxyImageQuerySchema.safeParse({ url: 'https://example.com/img.png' }).success
    ).toBe(true)

    // ranking
    expect(rankingQuerySchema.safeParse({ limit: 200 }).success).toBe(false)
    expect(rankingQuerySchema.safeParse({ limit: 50 }).success).toBe(true)

    // recomendacion
    expect(paramsRecomendacionUsuarioSchema.safeParse({ usuarioId: '' }).success).toBe(false)
    expect(paramsRecomendacionUsuarioSchema.safeParse({ usuarioId: 'usr-456' }).success).toBe(true)
  })
})
