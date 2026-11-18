import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { BotonLista } from '../components/BotonLista'
import styles from '../components/BotonLista.module.css'

// La lista guarda el id interno del anime; el botón recibe el externalId (MAL).
const lista = [
  { animeId: 'uuid-anime-1', usuarioId: 'yo', estados: ['Viendo'], anime: { externalId: '5114' } },
  { animeId: 'uuid-anime-2', usuarioId: 'otro', estados: ['Por Ver'], anime: { externalId: '9253' } },
]

vi.mock('../../../hooks/useBiblioteca', () => ({
  useBiblioteca: () => ({
    lista,
    columnas: [{ id: 'c1', nombre: 'Viendo' }, { id: 'c2', nombre: 'Por Ver' }],
    agregar: vi.fn().mockResolvedValue(undefined),
  }),
}))

vi.mock('../../../store/authStore', () => ({
  useAuthStore: (sel: (s: unknown) => unknown) => sel({ usuario: { id: 'yo' } }),
}))

const renderBoton = (animeId: string) =>
  render(<MemoryRouter><BotonLista animeId={animeId} /></MemoryRouter>)

describe('BotonLista', () => {
  it('marca la lista en la que ya está el anime aunque reciba el externalId', () => {
    renderBoton('5114')
    const boton = screen.getByRole('button', { name: /Añadir a Lista/ })
    expect(boton.className).toContain(styles.btnAdded)
    fireEvent.click(boton)
    expect(screen.getByRole('button', { name: /Viendo/ }).className).toContain(styles.opcionActiva)
    expect(screen.getByRole('button', { name: /Por Ver/ }).className).not.toContain(styles.opcionActiva)
  })

  it('no cuenta entradas de otros usuarios (listas compartidas o guardadas)', () => {
    renderBoton('9253')
    expect(screen.getByRole('button', { name: /Añadir a Lista/ }).className).not.toContain(styles.btnAdded)
  })
})
