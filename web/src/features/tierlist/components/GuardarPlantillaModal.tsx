import React from 'react'
import { Check } from 'lucide-react'
import styles from '../pages/TierListPage.module.css'

interface Props {
  isOpen: boolean
  onClose: () => void
  nombrePlantilla: string
  setNombrePlantilla: (val: string) => void
  guardando: boolean
  onGuardar: () => void
}

export const GuardarPlantillaModal: React.FC<Props> = ({
  isOpen,
  onClose,
  nombrePlantilla,
  setNombrePlantilla,
  guardando,
  onGuardar
}) => {
  if (!isOpen) return null

  return (
    <div 
      role="button" 
      tabIndex={0} 
      className={styles.modalOverlay} 
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} 
      onClick={onClose}
    >
      <div 
        role="button" 
        tabIndex={0} 
        className={styles.modalContent} 
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} 
        onClick={e => e.stopPropagation()}
      >
        <h3>Guardar Plantilla</h3>
        <p style={{ fontSize: 14, color: 'var(--color-texto-suave)', marginBottom: 16 }}>
          Dale un nombre a tu plantilla para que otros puedan usarla.
        </p>
        <input
          type="text"
          placeholder="Ej: Personajes de Jujutsu Kaisen"
          className={styles.modalInput}
          value={nombrePlantilla}
          onChange={e => setNombrePlantilla(e.target.value)}
          autoFocus
        />
        <div className={styles.modalActions}>
          <button className={styles.btnCancel} onClick={onClose}>Cancelar</button>
          <button 
            className={styles.btnSubmit} 
            onClick={onGuardar} 
            disabled={!nombrePlantilla.trim() || guardando}
          >
            {guardando ? 'Guardando...' : <><Check size={16}/> Guardar</>}
          </button>
        </div>
      </div>
    </div>
  )
}
