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
    const logrosAdquiridosRaw = await this.logroRepository.obtenerLogrosUsuario(usuarioId)
    const logrosAdquiridos = logrosAdquiridosRaw.map(lu => ({
      id: lu.id,
      logroId: lu.logroId,
      usuarioId: lu.usuarioId,
      desbloqueadoEn: lu.desbloqueadoEn
    }))

    const usuarioLogros = new UsuarioLogros(usuarioId, logrosAdquiridos)
    if (!usuarioLogros.puedeDesbloquear({ id: logro.id, nombre: logro.nombre, condicion: logro.condicion })) {
      return null // Ya lo tiene
    }

    // 3. Verificar si cumple la condición
    const cumple = await this.logroRepository.verificarCondicionLogro(usuarioId, condicion)
    if (cumple) {
      await this.logroRepository.otorgarLogro(usuarioId, logro.id)
      return logro
    }
    return null
  }
}
