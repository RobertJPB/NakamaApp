import { describe, it, expect } from 'vitest'
import { crearColumnaSchema, actualizarColumnaSchema } from '../presentation/validations/schemas'

const DATA_URI = 'data:image/png;base64,iVBORw0KGgo='

describe('Esquemas de listas: portada', () => {
  it('acepta una portada con enlace https', () => {
    expect(crearColumnaSchema.safeParse({ nombre: 'Favs', imagenUrl: 'https://x.supabase.co/a.jpg' }).success).toBe(true)
    expect(actualizarColumnaSchema.safeParse({ imagenUrl: 'https://x.supabase.co/a.jpg' }).success).toBe(true)
  })

  it('rechaza portadas incrustadas como data URI', () => {
    expect(crearColumnaSchema.safeParse({ nombre: 'Favs', imagenUrl: DATA_URI }).success).toBe(false)
    expect(actualizarColumnaSchema.safeParse({ imagenUrl: DATA_URI }).success).toBe(false)
  })

  it('permite editar sin tocar la portada o quitarla', () => {
    expect(actualizarColumnaSchema.safeParse({ nombre: 'Nuevo nombre' }).success).toBe(true)
    expect(actualizarColumnaSchema.safeParse({ imagenUrl: null }).success).toBe(true)
  })
})
