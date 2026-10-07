import {
  LogroAsignadoProps,
  LogroDefinicionProps,
  IMetricasUsuario,
} from '../entities/UsuarioLogros'

export interface LogroDTO extends LogroDefinicionProps {
  desbloqueado: boolean
  obtenidoEn: Date | null
}

export interface ILogroRepository {
  obtenerLogrosUsuario(usuarioId: string): Promise<LogroDTO[]>
  obtenerTodosLosLogros(): Promise<LogroDefinicionProps[]>
  otorgarLogro(usuarioId: string, logroId: string): Promise<void>
  obtenerLogroPorCondicion(condicion: string): Promise<LogroDefinicionProps | null>
  obtenerMetricasUsuario(usuarioId: string): IMetricasUsuario
  obtenerLogrosAsignados(usuarioId: string): Promise<LogroAsignadoProps[]>
}
