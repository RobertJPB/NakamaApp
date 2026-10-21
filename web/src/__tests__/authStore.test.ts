/**
 * Tests unitarios para authStore (Zustand).
 *
 * Verifica el estado inicial, mutaciones de setUsuario y la acción signOut.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

// ── mocks ─────────────────────────────────────────────────────────────────────

const { mockSupabaseSignOut, mockQueryClientClear } = vi.hoisted(() => ({
  mockSupabaseSignOut: vi.fn().mockResolvedValue({}),
  mockQueryClientClear: vi.fn(),
}))

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      signOut: mockSupabaseSignOut,
    },
  },
}))

vi.mock('../lib/queryClient', () => ({
  queryClient: {
    clear: mockQueryClientClear,
  },
}))

import { useAuthStore } from '../store/authStore'

// ── suite ─────────────────────────────────────────────────────────────────────

describe('authStore', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Resetear el store a su estado inicial entre tests
    useAuthStore.setState({ usuario: null, cargando: true })
  })

  it('el estado inicial es usuario null y cargando true', () => {
    const { usuario, cargando } = useAuthStore.getState()
    expect(usuario).toBeNull()
    expect(cargando).toBe(true)
  })

  it('setUsuario actualiza el usuario y deja cargando en false', () => {
    const user = {
      id: 'u1',
      username: 'nakama',
      nombreDisplay: 'Nakama User',
      creadoEn: new Date().toISOString(),
      totalSeguidores: 0,
      totalSiguiendo: 0,
      totalAnimesLista: 0,
      totalResenas: 0,
    }
    useAuthStore.getState().setUsuario(user)

    const { usuario, cargando } = useAuthStore.getState()
    expect(usuario).toEqual(user)
    expect(cargando).toBe(false)
  })

  it('setUsuario con null limpia el usuario y deja cargando en false', () => {
    useAuthStore.setState({ usuario: { id: 'u1' } as never, cargando: false })
    useAuthStore.getState().setUsuario(null)

    expect(useAuthStore.getState().usuario).toBeNull()
    expect(useAuthStore.getState().cargando).toBe(false)
  })

  it('signOut llama a supabase.auth.signOut y limpia el store', async () => {
    useAuthStore.setState({ usuario: { id: 'u1' } as never, cargando: false })

    await useAuthStore.getState().signOut()

    expect(mockSupabaseSignOut).toHaveBeenCalledOnce()
    expect(useAuthStore.getState().usuario).toBeNull()
  })

  it('signOut llama a queryClient.clear para invalidar la caché', async () => {
    await useAuthStore.getState().signOut()
    expect(mockQueryClientClear).toHaveBeenCalledOnce()
  })

  it('necesitaReaceptarTerminos puede almacenarse en el usuario', () => {
    const user = {
      id: 'u1',
      username: 'test',
      nombreDisplay: 'Test',
      creadoEn: new Date().toISOString(),
      totalSeguidores: 0,
      totalSiguiendo: 0,
      totalAnimesLista: 0,
      totalResenas: 0,
      necesitaReaceptarTerminos: true,
    }
    useAuthStore.getState().setUsuario(user)

    expect(useAuthStore.getState().usuario?.necesitaReaceptarTerminos).toBe(true)
  })
})
