import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { AnimeCard } from '../AnimeCard'

// CSS modules are auto-mocked by vitest (returns empty objects) so no special setup needed

const BASE_PROPS = {
  externalId: '123',
  titulo: 'Kimetsu no Yaiba',
  imagenUrl: 'https://example.com/kimetsu.jpg',
}

describe('AnimeCard', () => {
  it('muestra el título del anime', () => {
    render(<AnimeCard {...BASE_PROPS} />)
    expect(screen.getByText('Kimetsu no Yaiba')).toBeDefined()
  })

  it('renderiza la imagen con el alt correcto', () => {
    render(<AnimeCard {...BASE_PROPS} />)
    const img = screen.getByAltText('Kimetsu no Yaiba') as HTMLImageElement
    expect(img.src).toContain('kimetsu.jpg')
  })

  it('muestra la calificación cuando se pasa', () => {
    render(<AnimeCard {...BASE_PROPS} calificacion={9.1} />)
    expect(screen.getByText(/9\.1/)).toBeDefined()
  })

  it('no muestra la calificación si no se pasa', () => {
    render(<AnimeCard {...BASE_PROPS} />)
    expect(screen.queryByText(/★/)).toBeNull()
  })

  it('muestra el tipo y año cuando se pasan', () => {
    render(<AnimeCard {...BASE_PROPS} tipo="TV" anio={2019} />)
    // tipoAnimeLabel('TV') = 'Anime'
    expect(screen.getByText('Anime · 2019')).toBeDefined()
  })

  it('no muestra el meta si no hay tipo ni año', () => {
    const { container } = render(<AnimeCard {...BASE_PROPS} />)
    // el párrafo de meta no debe aparecer
    const p = container.querySelector('p')
    expect(p).toBeNull()
  })

  it('llama a onClick cuando se hace clic', () => {
    const onClick = vi.fn()
    render(<AnimeCard {...BASE_PROPS} onClick={onClick} />)
    const article = screen.getByRole('button')
    fireEvent.click(article)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('no tiene role="button" si no se pasa onClick', () => {
    render(<AnimeCard {...BASE_PROPS} />)
    // no debe haber botón
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('muestra el estado si se pasa', () => {
    render(<AnimeCard {...BASE_PROPS} estado="Viendo" />)
    expect(screen.getByText('Viendo')).toBeDefined()
  })
})
