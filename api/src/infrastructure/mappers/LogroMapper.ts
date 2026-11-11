import { Logro, UsuarioLogro } from '@prisma/client'
import { LogroDTO } from '../../domain/repositories/ILogroRepository'
import { LogroAsignadoProps, LogroDefinicionProps } from '../../domain/entities/UsuarioLogros'

export class LogroMapper {
  static toDefinicionProps(logro: Logro): LogroDefinicionProps {
    return {
      id: logro.id,
      nombre: logro.nombre,
      condicion: logro.condicion || '',
      descripcion: logro.descripcion,
      imagenUrl: logro.imagenUrl,
    }
  }

  static toAsignadoProps(usuarioLogro: UsuarioLogro): LogroAsignadoProps {
    return {
      id: usuarioLogro.logroId, // As fallback if no separate ID needed
      logroId: usuarioLogro.logroId,
      usuarioId: usuarioLogro.usuarioId,
      desbloqueadoEn: usuarioLogro.obtenidoEn,
    }
  }

  static toDTO(logro: Logro, usuarioLogro?: UsuarioLogro, desbloqueado = false): LogroDTO {
    return {
      id: logro.id,
      nombre: logro.nombre,
      condicion: logro.condicion || '',
      descripcion: logro.descripcion,
      imagenUrl: logro.imagenUrl,
      creadoEn: logro.creadoEn,
      desbloqueado,
      obtenidoEn: usuarioLogro?.obtenidoEn || null,
    }
  }
}
