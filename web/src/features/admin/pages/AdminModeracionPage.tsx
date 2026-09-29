import React, { useState } from 'react'
import { Layout } from '../../../components/shared/Layout'
import { api } from '../../../lib/axios'
import { Shield, CheckCircle, AlertTriangle, MessageSquare, User, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import styles from './AdminModeracionPage.module.css'

interface Reporte {
  id: string
  reportadorId: string
  reportadoId?: string
  tipoContenido: string
  contenidoId?: string
  motivo: string
  descripcion?: string
  estado: string
  creadoEn: string
  reportador: {
    username: string
    nombreDisplay: string
    avatarUrl?: string
  }
  reportado?: {
    username: string
    nombreDisplay: string
    avatarUrl?: string
  }
}

export const AdminModeracionPage: React.FC = () => {
  const [filtro, setFiltro] = useState<'PENDIENTE' | 'RESUELTO' | 'DESCARTADO'>('PENDIENTE')
  const queryClient = useQueryClient()

  const { data: reportes = [], isLoading: cargando } = useQuery({
    queryKey: ['admin-reportes', filtro],
    queryFn: async () => {
      const res = await api.get(`/api/reportes?estado=${filtro}`)
      return res.data as Reporte[]
    }
  })

  const resolverMutation = useMutation({
    mutationFn: async ({ id, estado, notasAdmin }: { id: string, estado: string, notasAdmin: string }) => {
      await api.put(`/api/reportes/${id}/resolver`, { estado, notasAdmin })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reportes', filtro] })
    },
    onError: () => alert('Error al resolver reporte')
  })

  const resolverReporte = (id: string, nuevoEstado: 'RESUELTO' | 'DESCARTADO', notas: string) => {
    resolverMutation.mutate({ id, estado: nuevoEstado, notasAdmin: notas })
  }

  const getIconForType = (type: string) => {
    switch (type) {
      case 'USUARIO': return <User size={16} />
      case 'RESENA': return <MessageSquare size={16} />
      case 'PUBLICACION': return <MessageSquare size={16} />
      default: return <AlertTriangle size={16} />
    }
  }

  return (
    <Layout>
      <div className={styles.wrap}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.titulo}><Shield size={28} /> Panel de Moderación</h1>
            <p className={styles.subtitulo}>Gestiona los reportes de la comunidad y mantén Nakama seguro.</p>
          </div>
        </div>

        <div className={styles.tabs}>
          <button 
            className={`${styles.tab} ${filtro === 'PENDIENTE' ? styles.tabActive : ''}`}
            onClick={() => setFiltro('PENDIENTE')}
          >
            Pendientes
          </button>
          <button 
            className={`${styles.tab} ${filtro === 'RESUELTO' ? styles.tabActive : ''}`}
            onClick={() => setFiltro('RESUELTO')}
          >
            Resueltos
          </button>
          <button 
            className={`${styles.tab} ${filtro === 'DESCARTADO' ? styles.tabActive : ''}`}
            onClick={() => setFiltro('DESCARTADO')}
          >
            Descartados
          </button>
        </div>

        {cargando ? (
          <div className={styles.empty}>Cargando reportes...</div>
        ) : reportes.length === 0 ? (
          <div className={styles.empty}>
            <CheckCircle size={48} className={styles.emptyIcon} />
            <p>No hay reportes {filtro.toLowerCase()}s en este momento.</p>
            <span>¡La comunidad está tranquila!</span>
          </div>
        ) : (
          <div className={styles.list}>
            {reportes.map(r => (
              <div key={r.id} className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardType}>
                    {getIconForType(r.tipoContenido)} 
                    <span>{r.tipoContenido}</span>
                  </div>
                  <span className={styles.date}>{new Date(r.creadoEn).toLocaleDateString()}</span>
                </div>

                <div className={styles.cardBody}>
                  <h3 className={styles.motivo}>{r.motivo}</h3>
                  {r.descripcion && <p className={styles.descripcion}>"{r.descripcion}"</p>}
                  
                  <div className={styles.users}>
                    <div className={styles.userBox}>
                      <span className={styles.userLabel}>Reportador</span>
                      <Link to={`/perfil/${r.reportador.username}`} className={styles.userLink}>
                        @{r.reportador.username}
                      </Link>
                    </div>
                    {r.reportado && (
                      <div className={styles.userBox}>
                        <span className={styles.userLabel}>Acusado</span>
                        <Link to={`/perfil/${r.reportado.username}`} className={styles.userLinkError}>
                          @{r.reportado.username}
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                {filtro === 'PENDIENTE' && (
                  <div className={styles.cardActions}>
                    <button 
                      className={styles.btnDescartar}
                      onClick={() => resolverReporte(r.id, 'DESCARTADO', 'Reporte sin fundamentos.')}
                    >
                      <Trash2 size={14} /> Descartar
                    </button>
                    <button 
                      className={styles.btnResolver}
                      onClick={() => {
                        const accion = prompt('¿Qué acción tomaste? (Ej: Post eliminado, Usuario baneado)')
                        if (accion) resolverReporte(r.id, 'RESUELTO', accion)
                      }}
                    >
                      <CheckCircle size={14} /> Marcar Resuelto
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}
