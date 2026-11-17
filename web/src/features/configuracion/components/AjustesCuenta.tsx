import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, KeyRound, Trash2, UserPen } from 'lucide-react'
import { configuracionApi } from '../api'
import { supabase } from '../../../lib/supabase'
import { Grupo, Fila, Aviso, type MensajeAjuste } from './ElementosAjustes'
import styles from '../pages/AjustesPage.module.css'

export const AjustesCuenta = ({ correo }: { correo: string }) => {
  const [enviando, setEnviando] = useState(false)
  const [mensajePass, setMensajePass] = useState<MensajeAjuste | null>(null)
  const [exportando, setExportando] = useState(false)
  const [mensajeExport, setMensajeExport] = useState<MensajeAjuste | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [mensajeEliminar, setMensajeEliminar] = useState<MensajeAjuste | null>(null)

  const cambiarContrasena = async () => {
    if (!correo) return
    setEnviando(true)
    setMensajePass(null)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(correo, {
        redirectTo: `${window.location.origin}/auth?reset=true`,
      })
      if (error) throw error
      setMensajePass({ tipo: 'exito', texto: 'Te hemos enviado un correo con el enlace. Revisa tu bandeja de entrada o spam.' })
    } catch {
      setMensajePass({ tipo: 'error', texto: 'No se pudo enviar el correo. Inténtalo de nuevo en unos minutos.' })
    } finally {
      setEnviando(false)
    }
  }

  const exportarDatos = async () => {
    setExportando(true)
    setMensajeExport(null)
    try {
      const response = await configuracionApi.exportarDatos()
      const blob = new Blob([response.data], { type: 'application/json' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `nakama-datos-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
      setMensajeExport({ tipo: 'exito', texto: 'Tus datos se han descargado.' })
    } catch {
      setMensajeExport({ tipo: 'error', texto: 'No se pudieron exportar tus datos. Inténtalo más tarde.' })
    } finally {
      setExportando(false)
    }
  }

  const eliminarCuenta = async () => {
    if (!window.confirm('¿Seguro que quieres eliminar tu cuenta para siempre? Se borrarán tu perfil, listas y reseñas, y no se puede deshacer.')) return
    setEliminando(true)
    setMensajeEliminar(null)
    try {
      await configuracionApi.eliminarCuenta()
      await supabase.auth.signOut()
      window.location.href = '/'
    } catch {
      setMensajeEliminar({ tipo: 'error', texto: 'No se pudo eliminar la cuenta. Inténtalo de nuevo o escribe a soporte.' })
      setEliminando(false)
    }
  }

  return (
    <>
      <Grupo titulo="Perfil">
        <Fila titulo="Tu perfil público" descripcion="Nombre, username, foto, banner y biografía." apilar>
          <Link to="/perfil/editar" className={styles.btn}>
            <UserPen size={16} /> Editar perfil
          </Link>
        </Fila>
      </Grupo>

      <Grupo titulo="Cuenta">
        <Fila
          titulo="Correo electrónico"
          descripcion={<><span className={styles.valor}>{correo || '—'}</span> · Solo lo ves tú.</>}
        />
        <Fila titulo="Contraseña" descripcion="Te enviaremos un enlace seguro a tu correo para cambiarla." apilar>
          <button type="button" className={styles.btn} onClick={cambiarContrasena} disabled={enviando || !correo}>
            <KeyRound size={16} /> {enviando ? 'Enviando…' : 'Cambiar contraseña'}
          </button>
        </Fila>
        <Aviso mensaje={mensajePass} />
      </Grupo>

      <Grupo titulo="Tus datos">
        <Fila titulo="Descargar mis datos" descripcion="Una copia de tu perfil, biblioteca, listas y reseñas en formato JSON." apilar>
          <button type="button" className={styles.btn} onClick={exportarDatos} disabled={exportando}>
            <Download size={16} /> {exportando ? 'Preparando…' : 'Descargar'}
          </button>
        </Fila>
        <Aviso mensaje={mensajeExport} />
      </Grupo>

      <Grupo titulo="Zona de peligro" peligro>
        <Fila titulo="Eliminar cuenta" descripcion="Borra tu cuenta y todos tus datos. No se puede deshacer." apilar>
          <button type="button" className={styles.btnPeligro} onClick={eliminarCuenta} disabled={eliminando}>
            <Trash2 size={16} /> {eliminando ? 'Eliminando…' : 'Eliminar cuenta'}
          </button>
        </Fila>
        <Aviso mensaje={mensajeEliminar} />
      </Grupo>
    </>
  )
}
