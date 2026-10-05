import { describe, it, expect } from 'vitest'
import { ResenaEntity, ResenaEntityProps } from '../ResenaEntity'
import { DomainError } from '../../errors/DomainError'

describe('ResenaEntity', () => {
  const baseProps: ResenaEntityProps = {
    id: 'resena-1',
    usuarioId: 'user-1',
    animeId: 'anime-1',
    calificacion: 8,
    contieneSpoiler: false,
    esPublica: true,
    creadoEn: new Date(),
  }

  it('debe permitir a su autor editarla', () => {
    const resena = new ResenaEntity(baseProps)
    resena.editar('user-1', { contenido: 'Nuevo contenido', calificacion: 9 })
    
    expect(resena.contenido).toBe('Nuevo contenido')
    expect(resena.calificacion).toBe(9)
  })

  it('debe lanzar DomainError si otro usuario intenta editarla', () => {
    const resena = new ResenaEntity(baseProps)
    
    expect(() => {
      resena.editar('user-2', { contenido: 'Hacked' })
    }).toThrow(DomainError)
  })

  it('debe lanzar DomainError si la calificación es inválida', () => {
    const resena = new ResenaEntity(baseProps)
    
    expect(() => {
      resena.editar('user-1', { calificacion: 15 }) // Max 10
    }).toThrow(DomainError)
  })
})
