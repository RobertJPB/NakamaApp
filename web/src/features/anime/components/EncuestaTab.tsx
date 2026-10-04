import React from 'react'
import styles from './ReviewModal.module.css'

interface Props {
  pregunta: string
  setPregunta: (val: string) => void
  opciones: string[]
  setOpciones: (val: string[]) => void
  error: string
  enviarEncuesta: () => void
  isPending: boolean
}

export const EncuestaTab: React.FC<Props> = ({
  pregunta,
  setPregunta,
  opciones,
  setOpciones,
  error,
  enviarEncuesta,
  isPending
}) => {
  return (
    <>
      <div className={styles.composeBody}>
        <div className={styles.formColFull}>
          <div className={styles.inputGroup}>
            <label>Pregunta</label>
            <input
              type="text"
              autoFocus
              placeholder="¿Cuál es tu personaje favorito de Chainsaw Man?"
              className={styles.temaInput}
              value={pregunta}
              onChange={e => setPregunta(e.target.value)}
            />
          </div>

          <div className={styles.inputGroup} style={{ marginTop: 16 }}>
            <label>Opciones</label>
            {opciones.map((op, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder={`Opción ${i + 1}`}
                  className={styles.temaInput}
                  value={op}
                  onChange={e => {
                    const next = [...opciones]
                    next[i] = e.target.value
                    setOpciones(next)
                  }}
                />
                {opciones.length > 2 && (
                  <button
                    className={styles.changeAnimeBtn}
                    onClick={() => setOpciones(opciones.filter((_, idx) => idx !== i))}
                  >✕</button>
                )}
              </div>
            ))}
            {opciones.length < 4 && (
              <button
                className={styles.changeAnimeBtn}
                style={{ marginTop: 4 }}
                onClick={() => setOpciones([...opciones, ''])}
              >Agregar opción</button>
            )}
          </div>

          {error && <p className={styles.error}>{error}</p>}
        </div>
      </div>
      <div className={styles.footer}>
        <button className={styles.saveBtn} onClick={enviarEncuesta} disabled={isPending}>
          {isPending ? 'Publicando...' : 'Publicar Encuesta'}
        </button>
      </div>
    </>
  )
}
