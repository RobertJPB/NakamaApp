import React from 'react'
import { Trash2 } from 'lucide-react'
import { AnimeCard } from '../../../components/ui/AnimeCard'
import { useNavigate } from 'react-router-dom'
import styles from '../pages/BibliotecaPage.module.css'
import type { ColumnaLista, EntradaBiblioteca, ResenaPersonalResumen } from '@nakama/shared'

interface Props {
  animesEnColumna: EntradaBiblioteca[]
  resenas: ResenaPersonalResumen[]
  tipoBiblioteca: string
  listaSeleccionada: ColumnaLista | null
  setConfirmBiblModal: (val: { animeId: string; propietarioId: string; listaNombre: string } | null) => void
}

export const ListaGrid: React.FC<Props> = ({
  animesEnColumna,
  resenas,
  tipoBiblioteca,
  listaSeleccionada,
  setConfirmBiblModal
}) => {
  const navigate = useNavigate()

  if (animesEnColumna.length === 0) {
    return (
      <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--color-texto-muted)' }}>
        <p>Esta lista está vacía.</p>
      </div>
    )
  }

  return (
    <div className={styles.listaGrid}>
      {animesEnColumna.map((entrada: { id?: string, animeId?: string, mangaId?: string, estados?: string[], anime?: { titulo?: string, externalId?: string, imagenUrl?: string, tipo?: string, episodios?: string | number, calificacionPromedio?: number | string }, manga?: { titulo?: string, externalId?: string, imagenUrl?: string, tipo?: string, calificacionPromedio?: number | string } }) => {
        const item = entrada.anime || entrada.manga
        if (!item) return null
        
        const resena = resenas.find(r => r.anime?.externalId === item.externalId || r.manga?.externalId === item.externalId)
        
        return (
          <div key={entrada.id || entrada.animeId || entrada.mangaId} className={styles.listRow}
            style={{ flexDirection: 'column', gap: '4px', padding: '8px' }}>
            
            <div style={{ width: '100%', position: 'relative' }}>
              <AnimeCard
                externalId={item.externalId || ''}
                titulo={item.titulo || ''}
                imagenUrl={item.imagenUrl || ''}
                tipo={item.tipo}
                onClick={() => item.externalId && navigate(`/${tipoBiblioteca === 'manga' ? 'manga' : 'anime'}/${item.externalId}`, { state: { initialData: item } })}
              />
              <button
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setConfirmBiblModal({ animeId: entrada.animeId || entrada.mangaId || '', propietarioId: listaSeleccionada?.propietario?.id || '', listaNombre: listaSeleccionada?.nombre || '' })
                }}
                style={{ position: 'absolute', top: 0, right: 0, background: 'none', border: 'none', color: '#666', cursor: 'pointer', padding: 0, lineHeight: 1 }}
                title="Eliminar de la lista"
              >
                <Trash2 size={13} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--color-texto-muted)' }}>
              <span>
                <span style={{ color: '#f1c40f' }}>★</span>{' '}
                {Number(item.calificacionPromedio) > 0 ? Number(item.calificacionPromedio).toFixed(1) : '—'}
              </span>

              {(entrada.anime?.episodios || entrada.anime?.titulo?.toLowerCase().includes('one piece')) && (
                <span style={{ opacity: 0.7 }}>
                  {entrada.anime?.titulo?.toLowerCase().includes('one piece') ? '+1000' : entrada.anime.episodios} ep.
                </span>
              )}

              {resena?.calificacion && (
                <span style={{ color: '#f1c40f', fontWeight: 700 }}><span>★</span> Tu nota: {resena.calificacion}</span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
