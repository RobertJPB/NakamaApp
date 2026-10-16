import { describe, it, expect } from 'vitest'
import { ComunidadPolicy } from '../../domain/policies/ComunidadPolicy'

describe('ComunidadPolicy', () => {
  describe('puedeEditar', () => {
    it('permite al creador editar la comunidad', () => {
      expect(ComunidadPolicy.puedeEditar('user-creator', 'user-creator', 'miembro')).toBe(true)
    })

    it('permite al admin editar la comunidad', () => {
      expect(ComunidadPolicy.puedeEditar('user-creator', 'user-admin', 'admin')).toBe(true)
    })

    it('deniega a un moderador o miembro común editar la comunidad', () => {
      expect(ComunidadPolicy.puedeEditar('user-creator', 'user-mod', 'moderador')).toBe(false)
      expect(ComunidadPolicy.puedeEditar('user-creator', 'user-regular', 'miembro')).toBe(false)
    })
  })

  describe('puedeEliminar', () => {
    it('solo permite al creador eliminar la comunidad', () => {
      expect(ComunidadPolicy.puedeEliminar('user-creator', 'user-creator')).toBe(true)
      expect(ComunidadPolicy.puedeEliminar('user-creator', 'user-admin')).toBe(false)
    })
  })

  describe('puedeExpulsar', () => {
    it('no permite autoexpulsarse', () => {
      const res = ComunidadPolicy.puedeExpulsar('creator', 'user-1', 'user-1', 'admin', 'admin')
      expect(res.permitido).toBe(false)
      expect(res.motivo).toBe('No puedes expulsarte a ti mismo')
    })

    it('no permite expulsar al creador', () => {
      const res = ComunidadPolicy.puedeExpulsar('creator', 'admin', 'creator', 'admin', 'admin')
      expect(res.permitido).toBe(false)
      expect(res.motivo).toBe('No puedes expulsar al creador')
    })

    it('un moderador no puede expulsar a otro moderador o admin', () => {
      const res = ComunidadPolicy.puedeExpulsar(
        'creator',
        'mod-1',
        'mod-2',
        'moderador',
        'moderador'
      )
      expect(res.permitido).toBe(false)
      expect(res.motivo).toBe('No puedes expulsar a este usuario')
    })

    it('un admin puede expulsar a un moderador o miembro', () => {
      const res = ComunidadPolicy.puedeExpulsar('creator', 'admin-1', 'mod-1', 'admin', 'moderador')
      expect(res.permitido).toBe(true)
    })
  })

  describe('puedeCambiarRol', () => {
    it('rechaza roles no soportados', () => {
      const res = ComunidadPolicy.puedeCambiarRol(
        'creator',
        'admin',
        'user',
        'admin',
        'super-admin'
      )
      expect(res.permitido).toBe(false)
      expect(res.motivo).toBe('Rol inválido')
    })

    it('un no-admin no puede cambiar roles', () => {
      const res = ComunidadPolicy.puedeCambiarRol('creator', 'mod', 'user', 'moderador', 'admin')
      expect(res.permitido).toBe(false)
      expect(res.motivo).toBe('Solo admins pueden cambiar roles')
    })

    it('no se puede cambiar el rol del creador', () => {
      const res = ComunidadPolicy.puedeCambiarRol('creator', 'admin', 'creator', 'admin', 'miembro')
      expect(res.permitido).toBe(false)
      expect(res.motivo).toBe('No se puede cambiar el rol del creador')
    })

    it('un admin puede cambiar el rol de otro miembro a moderador', () => {
      const res = ComunidadPolicy.puedeCambiarRol('creator', 'admin', 'user', 'admin', 'moderador')
      expect(res.permitido).toBe(true)
    })
  })

  describe('puedeModerarPublicacion', () => {
    it('permite al autor eliminar su propia publicación', () => {
      expect(ComunidadPolicy.puedeModerarPublicacion('author-1', 'author-1', null)).toBe(true)
    })

    it('permite a un moderador o admin eliminar publicaciones ajenas', () => {
      expect(ComunidadPolicy.puedeModerarPublicacion('author-1', 'mod-1', 'moderador')).toBe(true)
      expect(ComunidadPolicy.puedeModerarPublicacion('author-1', 'admin-1', 'admin')).toBe(true)
    })

    it('deniega a otro miembro común eliminar publicaciones ajenas', () => {
      expect(ComunidadPolicy.puedeModerarPublicacion('author-1', 'regular-user', 'miembro')).toBe(
        false
      )
    })
  })
})
