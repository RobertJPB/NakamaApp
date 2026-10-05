import React, { RefObject } from 'react'
import { Search, User, Tv, Upload, X } from 'lucide-react'
import styles from '../pages/TierListPage.module.css'

interface TierItem {
  id: string
  externalId: string
  titulo: string
  imagenUrl: string
  esPersonaje?: boolean
  animeTitulo?: string
}

interface Props {
  busqueda: string
  handleSearch: (e: React.ChangeEvent<HTMLInputElement>) => void
  buscando: boolean
  queryValida: boolean
  hasResults: boolean
  debouncedBusqueda: string
  personajesRes: TierItem[]
  animesRes: TierItem[]
  handleAddItem: (item: TierItem) => void
  pool: TierItem[]
  handleDragOver: (e: React.DragEvent) => void
  handleDragLeave: (e: React.DragEvent) => void
  handleDrop: (e: React.DragEvent, targetId: string) => void
  handleDragStart: (e: React.DragEvent, item: TierItem, sourceId: string) => void
  removeItem: (item: TierItem) => void
  fileInputRef: RefObject<HTMLInputElement>
  handleImageImport: (e: React.ChangeEvent<HTMLInputElement>) => void
  getImageUrl: (url: string) => string
  itemKey: (i: TierItem) => string
}

export const TierListSidebar: React.FC<Props> = ({
  busqueda,
  handleSearch,
  buscando,
  queryValida,
  hasResults,
  debouncedBusqueda,
  personajesRes,
  animesRes,
  handleAddItem,
  pool,
  handleDragOver,
  handleDragLeave,
  handleDrop,
  handleDragStart,
  removeItem,
  fileInputRef,
  handleImageImport,
  getImageUrl,
  itemKey
}) => {
  return (
    <div className={styles.sidebar}>
      <div className={styles.searchBox}>
        <Search size={16} className={styles.searchIcon} />
        <input
          type="text"
          placeholder="Buscar animes o personajes..."
          className={styles.searchInput}
          value={busqueda}
          onChange={handleSearch}
          maxLength={60}
          autoComplete="off"
          autoCapitalize="off"
          aria-label="Buscar animes o personajes"
        />
        {buscando && (
          <span className={styles.searchSpinner} title="Buscando...">
            <span className={styles.spinner} />
          </span>
        )}
      </div>

      {queryValida && (hasResults || buscando) && (
        <div className={`${styles.searchResults} ${buscando ? styles.searchResultsLoading : ''}`}>
          {buscando && personajesRes.length === 0 && animesRes.length === 0 && (
            <div className={styles.searchStatus}>
              <span className={styles.spinner} /> Buscando "{debouncedBusqueda.trim()}"...
            </div>
          )}
          {!buscando && !hasResults && (
            <div className={styles.searchStatus}>
              Sin resultados para "{debouncedBusqueda.trim()}"
            </div>
          )}
          {personajesRes.length > 0 && (
            <>
              <div className={styles.resultSection}>
                <User size={12} /> Personajes
              </div>
              {personajesRes.map((res) => (
                <div role="button" tabIndex={0} key={`char_${res.externalId}`} className={styles.resultItem} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => handleAddItem(res)}>
                  <img src={res.imagenUrl} alt={res.titulo} className={`${styles.resultImg} ${styles.resultImgChar}`} />
                  <div>
                    <span className={styles.resultTitle}>{res.titulo}</span>
                    {res.animeTitulo && (
                      <span className={styles.resultAnime}>{res.animeTitulo}</span>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}
          {animesRes.length > 0 && (
            <>
              <div className={styles.resultSection}>
                <Tv size={12} /> Animes
              </div>
              {animesRes.map((res: TierItem) => (
                <div role="button" tabIndex={0} key={res.externalId} className={styles.resultItem} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => handleAddItem(res)}>
                  <img src={res.imagenUrl} alt={res.titulo} className={styles.resultImg} />
                  <span className={styles.resultTitle}>{res.titulo}</span>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      <div className={styles.poolHeader}>
        <h3 className={styles.poolTitle}>
          Disponibles (Arrastra desde aquí)
        </h3>
        <button 
          onClick={() => fileInputRef.current?.click()} 
          className={styles.btnImportar}
        >
          <Upload size={14} /> Importar
        </button>
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleImageImport} 
          accept="image/*" 
          style={{ display: 'none' }} 
        />
      </div>

      <div
        className={styles.pool}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={(e) => handleDrop(e, 'pool')}
      >
        {pool.length === 0 && <span style={{ color: 'var(--color-texto-muted)', fontSize: '12px', padding: '8px' }}>Busca animes o personajes para añadirlos aquí.</span>}
        {pool.map(item => (
          <div
            key={itemKey(item)}
            className={styles.animeCard}
            draggable
            onDragStart={(e) => handleDragStart(e, item, 'pool')}
            title={item.titulo + (item.animeTitulo ? ` (${item.animeTitulo})` : '')}
          >
            {item.imagenUrl && (
              <img 
                src={getImageUrl(item.imagenUrl)} 
                alt={item.titulo} 
                crossOrigin="anonymous" 
                className={styles.animeImg} 
                onError={(e) => { 
                  if (e.currentTarget.src !== item.imagenUrl && !item.imagenUrl.startsWith('data:')) {
                    e.currentTarget.removeAttribute('crossOrigin');
                    e.currentTarget.src = item.imagenUrl;
                  } else {
                    e.currentTarget.style.display = 'none'; 
                  }
                }}
              />
            )}
            <span className={styles.animeFallbackText}>{item.titulo}</span>
            <button className={styles.removeBtn} onClick={() => removeItem(item)}>
              <X size={12} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
