import React from 'react'
import type { SearchAnimeResult, ColumnaLista, EntradaBiblioteca } from '@nakama/shared'

interface Props {
  isOpen: boolean
  onClose: () => void
  searchQuery: string
  setSearchQuery: (val: string) => void
  isSearching: boolean
  searchResults: SearchAnimeResult[]
  listaSeleccionada: ColumnaLista | null
  lista: EntradaBiblioteca[]
  handleAgregarAnime: (anime: SearchAnimeResult) => void
  addingStates: Record<string, 'adding' | 'added' | 'error'>
}

export const SearchModal: React.FC<Props> = ({
  isOpen,
  onClose,
  searchQuery,
  setSearchQuery,
  isSearching,
  searchResults,
  listaSeleccionada,
  lista,
  handleAgregarAnime,
  addingStates
}) => {
  if (!isOpen) return null

  return (
    <div role="button" tabIndex={0} style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.8)', zIndex: 9999,
      display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '10vh'
    }} onClick={onClose} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClose(); } }}>
      <div role="button" tabIndex={0} style={{
        background: '#121212', padding: '24px', borderRadius: '8px',
        width: '90%', maxWidth: '500px', border: '1px solid var(--color-borde)',
        display: 'flex', flexDirection: 'column', gap: '16px'
      }} onClick={e => e.stopPropagation()} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); } }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Buscar Anime</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>✕</button>
        </div>
        <input
          autoFocus
          placeholder="Escribe el nombre del anime..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          style={{
            width: '100%', padding: '12px', borderRadius: '4px',
            background: 'rgba(0,0,0,0.4)', border: '1px solid var(--color-borde-suave)',
            color: '#fff', fontSize: '1rem'
          }}
        />
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
          {isSearching ? (
            <p style={{ color: 'var(--color-texto-muted)', textAlign: 'center' }}>Buscando...</p>
          ) : searchResults.length > 0 ? (
            searchResults.map(anime => {
              const yaEsta = listaSeleccionada ? lista.some((e: { animeId?: string | number, anime?: { externalId?: string | number }, estados?: string[] }) => 
                (e.animeId === (anime.externalId || anime.id) || e.anime?.externalId === (anime.externalId || anime.id)) &&
                e.estados?.includes(listaSeleccionada.nombre)
              ) : false;

              return (
                <div role="button" tabIndex={0} 
                  key={anime.id || anime.externalId || anime.titulo}
                  style={{
                    display: 'flex', gap: '12px', padding: '8px', borderRadius: '4px',
                    background: 'rgba(0,0,0,0.4)', cursor: yaEsta ? 'default' : 'pointer', alignItems: 'center'
                  }}
                  onClick={() => !yaEsta && handleAgregarAnime(anime)}
                  onMouseEnter={e => !yaEsta && (e.currentTarget.style.background = 'rgba(0,0,0,0.6)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(0,0,0,0.4)')}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!yaEsta) handleAgregarAnime(anime); } }}
                >
                  <img 
                    src={anime.imagenUrl || anime.coverImage?.large || 'https://placehold.co/40x56/1e2023/5c6066?text=?'} 
                    alt={anime.titulo || anime.title?.romaji || 'Anime'} 
                    style={{ width: '40px', height: '56px', objectFit: 'cover', borderRadius: '4px' }} 
                    onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => { e.currentTarget.src = 'https://placehold.co/40x56/1e2023/5c6066?text=?' }}
                  />
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h4 style={{ fontSize: '0.9rem', margin: 0 }}>{anime.titulo || anime.title?.romaji}</h4>
                    {anime.tipo === 'MANGA' || anime.tipo === 'NOVEL' ? (
                      <span style={{ fontSize: '0.6rem', padding: '2px 6px', background: 'var(--color-primario)', borderRadius: '4px', fontWeight: 'bold' }}>
                        {anime.tipo === 'MANGA' ? 'Manga' : 'Novela'}
                      </span>
                    ) : null}
                  </div>
                  {addingStates[anime.id || anime.externalId || anime.titulo || 'default'] === 'adding' ? (
                    <span style={{ color: '#b0b3b8', fontSize: '0.8rem' }}>Añadiendo...</span>
                  ) : addingStates[anime.id || anime.externalId || anime.titulo || 'default'] === 'error' ? (
                    <span style={{ color: '#e74c3c', fontSize: '0.8rem', fontWeight: 'bold' }}>Error</span>
                  ) : yaEsta ? (
                    <span style={{ color: 'var(--color-texto-muted)', fontSize: '0.8rem', fontWeight: 'bold' }}>En lista</span>
                  ) : (
                    <span style={{ color: 'var(--color-acento)', fontSize: '0.8rem', fontWeight: 'bold' }}>+ Añadir</span>
                  )}
                </div>
              );
            })
          ) : searchQuery ? (
            <p style={{ color: 'var(--color-texto-muted)', textAlign: 'center' }}>No se encontraron resultados</p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
