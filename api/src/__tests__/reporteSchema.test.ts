import { describe, it, expect } from 'vitest'
import { reporteSchema } from '../presentation/validations/schemas'

// El formulario de denuncia de la web (ReportarModal) envía exactamente este formato
describe('reporteSchema', () => {
  it('acepta lo que envía el formulario de denuncia y conserva tipo y motivo', () => {
    const r = reporteSchema.safeParse({
      tipoContenido: 'COMENTARIO',
      contenidoId: 'c-1',
      reportadoId: 'u-2',
      motivo: 'Spam o autopromoción',
      descripcion: 'Publica enlaces raros',
    })
    expect(r.success).toBe(true)
    expect(r.success && r.data).toMatchObject({ tipoContenido: 'COMENTARIO', motivo: 'Spam o autopromoción' })
  })

  it('acepta una denuncia sin detalles', () => {
    expect(reporteSchema.safeParse({ tipoContenido: 'USUARIO', reportadoId: 'u-2', motivo: 'Otro' }).success).toBe(true)
  })

  it('rechaza sin motivo o con un tipo desconocido', () => {
    expect(reporteSchema.safeParse({ tipoContenido: 'RESENA', contenidoId: 'r-1' }).success).toBe(false)
    expect(reporteSchema.safeParse({ tipoContenido: 'ANIME', motivo: 'Otro' }).success).toBe(false)
  })
})
