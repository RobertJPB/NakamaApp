import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { User, Shield, FileText, ChevronRight, type LucideIcon } from 'lucide-react'
import { Layout } from '../../../components/shared/Layout'
import { configuracionApi } from '../api'
import { useAuth } from '../../../hooks/useAuth'
import { AjustesCuenta } from '../components/AjustesCuenta'
import { Grupo, Fila, Interruptor, Aviso, type MensajeAjuste } from '../components/ElementosAjustes'
import styles from './AjustesPage.module.css'

type Seccion = 'cuenta' | 'privacidad' | 'legal'

const SECCIONES: { id: Seccion; etiqueta: string; icono: LucideIcon }[] = [
  { id: 'cuenta', etiqueta: 'Mi cuenta', icono: User },
  { id: 'privacidad', etiqueta: 'Privacidad', icono: Shield },
  { id: 'legal', etiqueta: 'Legal', icono: FileText },
]

const esSeccion = (v: string | null): v is Seccion => SECCIONES.some(s => s.id === v)

export const AjustesPage: React.FC = () => {
  const { usuario } = useAuth()
  // La sección va en la URL (?seccion=privacidad) para poder enlazarla y volver con el botón atrás
  const [searchParams, setSearchParams] = useSearchParams()
  const param = searchParams.get('seccion')
  const seccion: Seccion = esSeccion(param) ? param : 'cuenta'

  const irA = (s: Seccion) => setSearchParams(s === 'cuenta' ? {} : { seccion: s }, { replace: true })

  return (
    <Layout>
      <div className={styles.page}>
        <header className={styles.cabecera}>
          <h1 className={styles.titulo}>Configuración</h1>
          <p className={styles.subtitulo}>Tu cuenta, tu privacidad y lo legal.</p>
        </header>

        <div className={styles.cuerpo}>
          <nav className={styles.menu} aria-label="Secciones de configuración">
            {SECCIONES.map(({ id, etiqueta, icono: Icono }) => (
              <button
                key={id}
                type="button"
                className={`${styles.menuItem} ${seccion === id ? styles.menuItemActivo : ''}`}
                aria-current={seccion === id ? 'page' : undefined}
                onClick={() => irA(id)}
              >
                <Icono size={18} /> {etiqueta}
              </button>
            ))}
          </nav>

          <div className={styles.contenido}>
            {seccion === 'cuenta' && <AjustesCuenta correo={usuario?.email ?? ''} />}
            {seccion === 'privacidad' && <AjustesPrivacidad />}
            {seccion === 'legal' && <AjustesLegal />}
          </div>
        </div>
      </div>
    </Layout>
  )
}

// ── Privacidad ──────────────────────────────────────────────

interface Privacidad {
  perfilPrivado: boolean
  resenasPublicas: boolean
  listasPublicas: boolean
}

const PRIVACIDAD_INICIAL: Privacidad = { perfilPrivado: false, resenasPublicas: true, listasPublicas: true }

const AjustesPrivacidad = () => {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<Privacidad>(PRIVACIDAD_INICIAL)
  const [guardado, setGuardado] = useState<Privacidad>(PRIVACIDAD_INICIAL)
  const [mensaje, setMensaje] = useState<MensajeAjuste | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: async () => (await configuracionApi.getMe()).data,
    staleTime: 5 * 60 * 1000,
  })

  useEffect(() => {
    if (!data) return
    const actual = {
      perfilPrivado: data.perfilPrivado ?? false,
      resenasPublicas: data.resenasPublicas ?? true,
      listasPublicas: data.listasPublicas ?? true,
    }
    setForm(actual)
    setGuardado(actual)
  }, [data])

  const guardarMutation = useMutation({
    mutationFn: async () => { await configuracionApi.actualizarMe(form) },
    onSuccess: () => {
      setGuardado(form)
      queryClient.invalidateQueries({ queryKey: ['me'] })
      setMensaje({ tipo: 'exito', texto: 'Cambios guardados.' })
      setTimeout(() => setMensaje(null), 3000)
    },
    onError: () => setMensaje({ tipo: 'error', texto: 'No se pudieron guardar los cambios. Inténtalo de nuevo.' }),
  })

  const hayCambios = (Object.keys(form) as (keyof Privacidad)[]).some(k => form[k] !== guardado[k])
  const alternar = (k: keyof Privacidad) => { setMensaje(null); setForm(f => ({ ...f, [k]: !f[k] })) }

  return (
    <>
      <Grupo titulo="Visibilidad">
        <Fila titulo="Perfil privado" descripcion="Solo tus seguidores aprobados pueden ver tu perfil y tus publicaciones.">
          <Interruptor etiqueta="Perfil privado" activo={form.perfilPrivado} onCambiar={() => alternar('perfilPrivado')} deshabilitado={isLoading} />
        </Fila>
        <Fila titulo="Reseñas públicas" descripcion="Tus reseñas aparecen en las fichas de cada anime.">
          <Interruptor etiqueta="Reseñas públicas" activo={form.resenasPublicas} onCambiar={() => alternar('resenasPublicas')} deshabilitado={isLoading} />
        </Fila>
        <Fila titulo="Listas públicas" descripcion="Otras personas pueden ver tu biblioteca y tus listas.">
          <Interruptor etiqueta="Listas públicas" activo={form.listasPublicas} onCambiar={() => alternar('listasPublicas')} deshabilitado={isLoading} />
        </Fila>
        <div className={styles.pieGrupo}>
          <Aviso mensaje={mensaje} />
          <button
            type="button"
            className={styles.btnPrimario}
            onClick={() => guardarMutation.mutate()}
            disabled={!hayCambios || guardarMutation.isPending}
          >
            {guardarMutation.isPending ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </Grupo>

      <AjustesBloqueados />
    </>
  )
}

interface UsuarioBloqueado { id: string; username: string; nombreDisplay?: string; avatarUrl?: string }

const AjustesBloqueados = () => {
  const queryClient = useQueryClient()

  const { data: bloqueados = [], isLoading, isError } = useQuery({
    queryKey: ['bloqueados'],
    queryFn: async () => {
      const res = await configuracionApi.getBloqueados()
      return (Array.isArray(res.data) ? res.data : []) as UsuarioBloqueado[]
    },
  })

  const desbloquearMutation = useMutation({
    mutationFn: async (id: string) => { await configuracionApi.desbloquear(id) },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bloqueados'] }),
  })

  return (
    <Grupo titulo="Usuarios bloqueados">
      {isLoading ? (
        <Fila titulo="Cargando…" />
      ) : isError ? (
        <Fila titulo="No se pudo cargar la lista" descripcion="Vuelve a intentarlo en unos minutos." />
      ) : bloqueados.length === 0 ? (
        <Fila titulo="No has bloqueado a nadie" descripcion="Quien bloquees no podrá ver tu perfil, seguirte ni comentarte." />
      ) : (
        bloqueados.map(u => (
          <div key={u.id} className={styles.fila}>
            <div className={styles.usuario}>
              {u.avatarUrl
                ? <img src={u.avatarUrl} alt="" className={styles.avatar} />
                : <span className={styles.avatar}>{(u.nombreDisplay?.[0] || u.username[0]).toUpperCase()}</span>}
              <div className={styles.filaTexto}>
                <p className={styles.filaTitulo}>{u.nombreDisplay || u.username}</p>
                <p className={styles.filaDesc}>@{u.username}</p>
              </div>
            </div>
            <button
              type="button"
              className={styles.btn}
              onClick={() => desbloquearMutation.mutate(u.id)}
              disabled={desbloquearMutation.isPending}
            >
              Desbloquear
            </button>
          </div>
        ))
      )}
    </Grupo>
  )
}

// ── Legal ───────────────────────────────────────────────────

const DOCUMENTOS = [
  { ruta: '/terminos', titulo: 'Términos y condiciones' },
  { ruta: '/privacidad', titulo: 'Política de privacidad' },
  { ruta: '/cookies', titulo: 'Política de cookies' },
  { ruta: '/reembolso', titulo: 'Política de reembolsos' },
  { ruta: '/soporte', titulo: 'Soporte y contacto' },
]

const AjustesLegal = () => (
  <Grupo titulo="Documentos">
    {DOCUMENTOS.map(d => (
      <Link key={d.ruta} to={d.ruta} className={`${styles.fila} ${styles.filaEnlace}`}>
        <p className={styles.filaTitulo}>{d.titulo}</p>
        <ChevronRight size={18} className={styles.chevron} />
      </Link>
    ))}
  </Grupo>
)
