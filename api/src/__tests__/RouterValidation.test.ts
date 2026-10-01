import { describe, it, expect } from 'vitest'
import app from '../presentation/app'
import listEndpoints from 'express-list-endpoints'

describe('Router Validation', () => {
  it('todas las rutas de escritura deben tener validación de esquema', () => {
    const endpoints = listEndpoints(app)
    
    const excepciones: string[] = []

    const rutasEscritura = endpoints.filter((ep) =>
      ep.methods.some((m) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(m))
    )

    const rutasSinValidacion = rutasEscritura.filter((ep) => {
      // Ignorar excepciones explícitas
      if (excepciones.includes(ep.path)) return false

      // 'validate' (nuestro middleware de validación zod) o algo que sugiera validación
      const tieneMiddlewareValidacion = ep.middlewares.some(
        (mw) => mw.includes('validate') || mw.includes('validador') || mw.includes('validator') || mw === 'uploadMiddleware' 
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
