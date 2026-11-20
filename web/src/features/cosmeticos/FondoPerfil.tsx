import React from 'react'
import { buscarFondoPerfil } from '@nakama/shared'
import { FondoAnimado } from './FondosAnimados'
import styles from './cosmeticos.module.css'

/** Estilo CSS de un banner que no es del catálogo: color, degradado o imagen */
const estiloBanner = (valor: string, posicion = 'center'): React.CSSProperties => ({
  background: valor.startsWith('/') || valor.startsWith('http')
    ? `url('${valor}') ${posicion} / cover no-repeat`
    : valor,
})

interface Props {
  /** El bannerUrl del usuario: `fondo:<id>`, un color, un degradado o una imagen */
  valor?: string | null
  className?: string
  /** Posición de las imágenes (las del perfil se centran un poco más arriba) */
  posicion?: string
  quieto?: boolean
}

/** Cabecera del perfil: dibuja el fondo del catálogo o, si no lo es, el color o la imagen */
export const FondoPerfil: React.FC<Props> = ({ valor, className = '', posicion, quieto }) => {
  const fondo = buscarFondoPerfil(valor)
  if (fondo) {
    return (
      <div className={`${className} ${styles.fondo}`}>
        <FondoAnimado id={fondo.id} quieto={quieto} />
      </div>
    )
  }
  return <div className={className} style={valor ? estiloBanner(valor, posicion) : undefined} />
}
