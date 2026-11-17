import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { AuthError, type User, type Session } from '@supabase/supabase-js'
import { useAuth } from '../../../hooks/useAuth'
import { useAuthStore, type UsuarioAutenticado } from '../../../store/authStore'
import { supabase } from '../../../lib/supabase'

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      signInWithOAuth: vi.fn(),
    },
  },
}))

vi.mock('../../../lib/capacitor', () => ({
  isNativePlatform: vi.fn(() => false),
  openOAuthUrl: vi.fn(),
}))

const mockUser = (fields: Partial<User> = {}): User => ({
  id: 'u1',
  app_metadata: {},
  user_metadata: {},
  aud: 'authenticated',
  created_at: new Date().toISOString(),
  ...fields,
})

const mockSession = (fields: Partial<Session> = {}): Session => ({
  access_token: 'fake-token',
  token_type: 'bearer',
  expires_in: 3600,
  refresh_token: 'fake-refresh',
  user: mockUser(),
  ...fields,
})

const mockAuthError = (message: string): AuthError => new AuthError(message, 400)

const mockUsuario = (fields: Partial<UsuarioAutenticado> = {}): UsuarioAutenticado => ({
  id: 'u1',
  username: 'zoro',
  nombreDisplay: 'Roronoa Zoro',
  creadoEn: new Date().toISOString(),
  totalSeguidores: 0,
  totalSiguiendo: 0,
  totalAnimesLista: 0,
  totalResenas: 0,
  ...fields,
})

describe('Flujo de Auth: useAuth hook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ usuario: null, cargando: false })
  })

  it('inicia sesión correctamente con email y contraseña', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValueOnce({
      data: { user: mockUser({ id: 'u1' }), session: mockSession() },
      error: null,
    })

    const { result } = renderHook(() => useAuth())

    await act(async () => {
      await result.current.signIn('test@nakama.com', 'secret123')
    })

    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'test@nakama.com',
      password: 'secret123',
    })
  })

  it('lanza error cuando signInWithPassword falla', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValueOnce({
      data: { user: null, session: null },
      error: mockAuthError('Invalid login credentials'),
    })

    const { result } = renderHook(() => useAuth())

    await expect(
      result.current.signIn('wrong@nakama.com', 'wrong')
    ).rejects.toThrow('El correo o la contraseña no son correctos.')
  })

  it('registra usuario con metadatos de username, nombre y confirmación de edad', async () => {
    vi.mocked(supabase.auth.signUp).mockResolvedValueOnce({
      data: { user: mockUser({ id: 'u2' }), session: null },
      error: null,
    })

    const { result } = renderHook(() => useAuth())

    await act(async () => {
      await result.current.signUp('new@nakama.com', 'pass123', 'luffy', 'Monkey D. Luffy', true, 'captcha-token-123')
    })

    expect(supabase.auth.signUp).toHaveBeenCalledWith({
      email: 'new@nakama.com',
      password: 'pass123',
      options: {
        captchaToken: 'captcha-token-123',
        data: {
          username: 'luffy',
          nombre: 'Monkey D. Luffy',
          edad_confirmada: true,
        },
      },
    })
  })

  it('rechaza el registro si no se confirma la edad mínima', async () => {
    const { result } = renderHook(() => useAuth())

    await expect(
      result.current.signUp('new@nakama.com', 'pass123', 'luffy', 'Monkey D. Luffy', false)
    ).rejects.toThrow('edad mínima')
  })

  it('cierra sesión y limpia el estado del usuario', async () => {
    useAuthStore.setState({
      usuario: mockUsuario({ id: 'u1', username: 'zoro' }),
      cargando: false,
    })

    vi.mocked(supabase.auth.signOut).mockResolvedValueOnce({ error: null })

    const { result } = renderHook(() => useAuth())

    await act(async () => {
      await result.current.signOut()
    })

    expect(supabase.auth.signOut).toHaveBeenCalled()
    expect(useAuthStore.getState().usuario).toBeNull()
  })
})
