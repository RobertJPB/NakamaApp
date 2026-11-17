/**
 * Tests unitarios para useAuth hook.
 *
 * Mockea completamente supabase y authStore para evitar dependencias externas.
 * No requiere red ni variables de entorno reales.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

// ── mocks ─────────────────────────────────────────────────────────────────────

const {
  mockSignInWithPassword,
  mockSignUp,
  mockSignInWithOAuth,
  mockSignOut,
  mockStoreUsuario,
  mockCargando,
  mockStoreSignOut,
} = vi.hoisted(() => ({
  mockSignInWithPassword: vi.fn(),
  mockSignUp: vi.fn(),
  mockSignInWithOAuth: vi.fn(),
  mockSignOut: vi.fn(),
  mockStoreUsuario: vi.fn().mockReturnValue(null),
  mockCargando: vi.fn().mockReturnValue(false),
  mockStoreSignOut: vi.fn(),
}))

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signUp: mockSignUp,
      signInWithOAuth: mockSignInWithOAuth,
      signOut: mockSignOut,
    },
  },
}))

vi.mock('../lib/capacitor', () => ({
  openOAuthUrl: vi.fn(),
  isNativePlatform: vi.fn().mockReturnValue(false),
}))

vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn((selector?: (s: unknown) => unknown) => {
    const state = {
      usuario: mockStoreUsuario(),
      cargando: mockCargando(),
      signOut: mockStoreSignOut,
    }
    if (typeof selector === 'function') return selector(state)
    return state
  }),
}))

import { useAuth } from '../hooks/useAuth'

// ── tests ─────────────────────────────────────────────────────────────────────

describe('useAuth hook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('expone estaAutenticado como false cuando no hay usuario', () => {
    mockStoreUsuario.mockReturnValue(null)
    const { estaAutenticado } = useAuth()
    expect(estaAutenticado).toBe(false)
  })

  it('expone estaAutenticado como true cuando hay usuario', () => {
    mockStoreUsuario.mockReturnValue({ id: 'u1', username: 'test' })
    const { estaAutenticado } = useAuth()
    expect(estaAutenticado).toBe(true)
  })

  it('signIn llama a supabase.auth.signInWithPassword con credenciales correctas', async () => {
    mockSignInWithPassword.mockResolvedValue({ error: null })
    const { signIn } = useAuth()
    await signIn('user@test.com', 'password123')
    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: 'user@test.com',
      password: 'password123',
    })
  })

  it('signIn lanza error cuando supabase devuelve error', async () => {
    mockSignInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials' } })
    const { signIn } = useAuth()
    await expect(signIn('bad@test.com', 'wrong')).rejects.toThrow('El correo o la contraseña no son correctos.')
  })

  it('signUp lanza error si edadConfirmada es false', async () => {
    const { signUp } = useAuth()
    await expect(signUp('u@t.com', 'pass', 'user', 'Name', false)).rejects.toThrow(
      /edad mínima/i
    )
    expect(mockSignUp).not.toHaveBeenCalled()
  })

  it('signUp llama a supabase con el captchaToken si se provee', async () => {
    mockSignUp.mockResolvedValue({ error: null })
    const { signUp } = useAuth()
    await signUp('u@t.com', 'pass123', 'user1', 'Name', true, 'test-captcha-token')
    expect(mockSignUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          captchaToken: 'test-captcha-token',
        }),
      })
    )
  })

  it('signUp llama a supabase sin captchaToken si no se provee', async () => {
    mockSignUp.mockResolvedValue({ error: null })
    const { signUp } = useAuth()
    await signUp('u@t.com', 'pass123', 'user1', 'Name', true)
    expect(mockSignUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.not.objectContaining({ captchaToken: expect.anything() }),
      })
    )
  })

  it('signUp pasa edad_confirmada en el metadata', async () => {
    mockSignUp.mockResolvedValue({ error: null })
    const { signUp } = useAuth()
    await signUp('u@t.com', 'pass123', 'user1', 'Name', true)
    expect(mockSignUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          data: expect.objectContaining({ edad_confirmada: true }),
        }),
      })
    )
  })

  it('signInWithGoogle lanza error si supabase devuelve error', async () => {
    mockSignInWithOAuth.mockResolvedValue({ data: null, error: { message: 'OAuth error' } })
    const { signInWithGoogle } = useAuth()
    await expect(signInWithGoogle()).rejects.toThrow('No se pudo iniciar sesión con Google')
  })

  it('signOut delega en el store', async () => {
    const { signOut } = useAuth()
    await signOut()
    expect(mockStoreSignOut).toHaveBeenCalled()
  })
})
