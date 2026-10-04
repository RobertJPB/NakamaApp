import React, { Dispatch, SetStateAction } from 'react'
import { X } from 'lucide-react'
import styles from '../pages/TierListPage.module.css'

interface TierItem {
  id: string
  externalId: string
  titulo: string
  imagenUrl: string
  esPersonaje?: boolean
  animeTitulo?: string
}

type TierRow = {
  id: string
  label: string
  color: string
  items: TierItem[]
}

interface Props {
  tiers: TierRow[]
  setTiers: Dispatch<SetStateAction<TierRow[]>>
  boardRef: React.RefObject<HTMLDivElement>
  dragOverItemInfo: { id: string, tierId: string, position: 'left' | 'right' } | null
  setDragOverItemInfo: (info: { id: string, tierId: string, position: 'left' | 'right' } | null) => void
  handleDragOver: (e: React.DragEvent) => void
  handleDragLeave: (e: React.DragEvent) => void
  handleDrop: (e: React.DragEvent, targetId: string) => void
  handleDragStart: (e: React.DragEvent, item: TierItem, sourceId: string) => void
  removeItem: (item: TierItem) => void
  getImageUrl: (url: string) => string
  itemKey: (i: TierItem) => string
}

export const TierBoard: React.FC<Props> = ({
  tiers,
  setTiers,
  boardRef,
  dragOverItemInfo,
  setDragOverItemInfo,
  handleDragOver,
  handleDragLeave,
  handleDrop,
  handleDragStart,
  removeItem,
  getImageUrl,
  itemKey
}) => {
  return (
    <div className={styles.tierBoard} ref={boardRef}>
      {tiers.map((tier) => (
        <div
          id={`tier-${tier.id}`}
          key={tier.id}
          className={styles.tierRow}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, tier.id)}
        >
          <div className={styles.tierLabel} style={{ backgroundColor: tier.color }}>
            <span
              contentEditable
              suppressContentEditableWarning
              className={styles.tierLabelEditable}
              onBlur={(e) => {
                const val = e.currentTarget.textContent || '';
                setTiers(prev => prev.map(t => t.id === tier.id ? { ...t, label: val } : t));
              }}
            >
              {tier.label}
            </span>
          </div>
          <div className={styles.tierContent}>
            {tier.items.map(item => (
              <div
                data-item-key={itemKey(item)}
                key={itemKey(item)}
                className={`${styles.animeCard} ${
                  dragOverItemInfo?.id === itemKey(item)
                    ? dragOverItemInfo.position === 'left' ? styles.dragIndicatorLeft : styles.dragIndicatorRight
                    : ''
                }`}
                draggable
                onDragStart={(e) => handleDragStart(e, item, tier.id)}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation(); 
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = e.clientX - rect.left;
                  const position = x < rect.width / 2 ? 'left' : 'right';
                  setDragOverItemInfo({ id: itemKey(item), tierId: tier.id, position });
                }}
                onDragLeave={() => {}}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDrop(e, tier.id);
                }}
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
      ))}
    </div>
  )
}
