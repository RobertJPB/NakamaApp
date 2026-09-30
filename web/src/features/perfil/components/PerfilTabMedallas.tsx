import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import { LogroCard } from '../components/LogroCard'
import styles from '../pages/PerfilPage.module.css'

interface Props {
  perfilId: string
  esMiPerfil: boolean
  onEquiparLogro: (logroId: string) => void
  logroDestacadoId: string | null
}

export const PerfilTabMedallas: React.FC<Props> = ({ perfilId, esMiPerfil, onEquiparLogro, logroDestacadoId }) => {
  const { data: logros = [], isLoading } = useQuery({
    queryKey: ['logros', perfilId],
    queryFn: async () => {
      const res = await api.get(`/api/logros/usuario/${perfilId}`)
      return res.data ?? []
    },
    enabled: !!perfilId
  })

  if (isLoading) {
    return (
      <div style={{ width: '100%' }}>
        <div className={styles.logroGrid}>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className={styles.logroCardSkeleton} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div style={{ width: '100%' }}>
      {/* Contador */}
      <div className={styles.logroHeader}>
        <span className={styles.logroContador}>
          <span className={styles.logroContadorNum}>
            {logros.filter((l: { desbloqueado: boolean }) => l.desbloqueado).length}
          </span>
          &nbsp;/&nbsp;{logros.length} logros desbloqueados
        </span>
      </div>

      <div className={styles.logroGrid}>
        {logros.map((logro: { id: string, nombre: string, descripcion: string, imagenUrl: string, condicion: string, obtenido: boolean, obtenidoEn: string | null, desbloqueado: boolean }) => (
          <LogroCard 
            key={logro.id} 
            logro={logro} 
            equipado={logroDestacadoId === logro.id}
            onEquipar={esMiPerfil ? () => onEquiparLogro(logro.id) : undefined}
          />
        ))}
      </div>
    </div>
  )
}
