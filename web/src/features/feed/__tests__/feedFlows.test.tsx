import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ComposerTrigger } from '../components/ComposerTrigger'
import { useAuthStore } from '../../../store/authStore'
import { feedApi } from '../api'
import { api } from '../../../lib/axios'

vi.mock('../../../lib/axios', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('Flujos de Feed', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ usuario: null, cargando: false })
  })

  describe('Componente ComposerTrigger', () => {
    it('no se renderiza si el usuario no ha iniciado sesión', () => {
      const { container } = render(<ComposerTrigger onClick={vi.fn()} />)
      expect(container.firstChild).toBeNull()
    })

    it('se renderiza correctamente con las iniciales del usuario y abre el composer al hacer click', () => {
      useAuthStore.setState({
        usuario: {
          id: 'u1',
          username: 'luffy',
          nombreDisplay: 'Monkey D. Luffy',
          avatarUrl: undefined,
          bannerUrl: undefined,
          creadoEn: new Date().toISOString(),
          totalSeguidores: 0,
          totalSiguiendo: 0,
          totalAnimesLista: 0,
          totalResenas: 0,
        },
        cargando: false,
      })

      const handleClick = vi.fn()
      render(<ComposerTrigger onClick={handleClick} />)

      expect(screen.getByText('¿Tienes algo en mente?')).toBeDefined()
      expect(screen.getByText('M')).toBeDefined()

      const trigger = screen.getByRole('button')
      fireEvent.click(trigger)
      expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('permite accionar el trigger mediante teclado con Enter', () => {
      useAuthStore.setState({
        usuario: {
          id: 'u2',
          username: 'zoro',
          nombreDisplay: 'Roronoa Zoro',
          avatarUrl: undefined,
          bannerUrl: undefined,
          creadoEn: new Date().toISOString(),
          totalSeguidores: 0,
          totalSiguiendo: 0,
          totalAnimesLista: 0,
          totalResenas: 0,
        },
        cargando: false,
      })

      const handleClick = vi.fn()
      render(<ComposerTrigger onClick={handleClick} />)

      const trigger = screen.getByRole('button')
      fireEvent.keyDown(trigger, { key: 'Enter' })
      expect(handleClick).toHaveBeenCalledTimes(1)
    })
  })

  describe('feedApi: Operaciones interactivas del Feed', () => {
    it('envía toggleLike a un post y devuelve la respuesta', async () => {
      vi.mocked(api.post).mockResolvedValueOnce({
        data: { dioLike: true, totalLikes: 42 },
      })

      const res = await feedApi.toggleLike('publicacion', 'post-100')
      expect(api.post).toHaveBeenCalledWith('/api/feed/publicacion/post-100/like')
      expect(res).toEqual({ dioLike: true, totalLikes: 42 })
    })

    it('publica un comentario en un item del feed', async () => {
      vi.mocked(api.post).mockResolvedValueOnce({
        data: { comentario: { id: 'c1', contenido: '¡Increíble anime!' } },
      })

      const res = await feedApi.comentar('publicacion', 'post-100', '¡Increíble anime!')
      expect(api.post).toHaveBeenCalledWith('/api/feed/publicacion/post-100/comentarios', {
        contenido: '¡Increíble anime!',
      })
      expect(res).toEqual({ id: 'c1', contenido: '¡Increíble anime!' })
    })

    it('elimina un item del feed', async () => {
      vi.mocked(api.delete).mockResolvedValueOnce({
        data: { exito: true },
      })

      const res = await feedApi.eliminarItemFeed('publicacion', 'post-100')
      expect(api.delete).toHaveBeenCalledWith('/api/feed/publicacion/post-100')
      expect(res).toEqual({ exito: true })
    })
  })
})
