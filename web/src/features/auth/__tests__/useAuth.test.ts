import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useAuth } from '../../../hooks/useAuth'
import { useAuthStore } from '../../../store/authStore'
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

describe('Flujo de Auth: useAuth hook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ usuario: null, cargando: false })
  })

  it('inicia sesión correctamente con email y contraseña', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValueOnce({
      data: { user: { id: 'u1' } as any, session: {} as any },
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
      error: { message: 'Credenciales inválidas' } as any,
    })

    const { result } = renderHook(() => useAuth())

    await expect(
      result.current.signIn('wrong@nakama.com', 'wrong')
    ).rejects.toThrow('Credenciales inválidas')
  })

  it('registra usuario con metadatos de username, nombre y confirmación de edad', async () => {
    vi.mocked(supabase.auth.signUp).mockResolvedValueOnce({
      data: { user: { id: 'u2' } as any, session: null },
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
      usuario: { id: 'u1', username: 'zoro' } as any,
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
