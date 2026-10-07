import { ILogroRepository } from '../../../domain/repositories/ILogroRepository'
import { UsuarioLogros } from '../../../domain/entities/UsuarioLogros'

export class LogrosUseCases {
  constructor(private logroRepository: ILogroRepository) {}

  async obtenerLogrosUsuario(usuarioId: string) {
    return this.logroRepository.obtenerLogrosUsuario(usuarioId)
  }

  async obtenerTodosLosLogros() {
    return this.logroRepository.obtenerTodosLosLogros()
  }

  async verificarYOtorgarLogro(usuarioId: string, condicion: string) {
    // 1. Obtener el logro asociado a esta condición
    const logro = await this.logroRepository.obtenerLogroPorCondicion(condicion)
    if (!logro) return null

    // 2. Comprobar si el usuario ya lo tiene
    const logrosAdquiridosRaw = await this.logroRepository.obtenerLogrosAsignados(usuarioId)
    const logrosAdquiridos = logrosAdquiridosRaw.map((lu) => ({
      id: lu.id,
      logroId: lu.logroId,
      usuarioId: lu.usuarioId,
      desbloqueadoEn: lu.desbloqueadoEn,
    }))

    const usuarioLogros = new UsuarioLogros(usuarioId, logrosAdquiridos)
    const metricas = this.logroRepository.obtenerMetricasUsuario(usuarioId)

    if (
      await usuarioLogros.puedeDesbloquear(
        { id: logro.id, nombre: logro.nombre, condicion: logro.condicion },
        metricas
      )
    ) {
      await this.logroRepository.otorgarLogro(usuarioId, logro.id)
      return logro
    }

    return null
  }
}
