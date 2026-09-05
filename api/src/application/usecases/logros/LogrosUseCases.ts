import { ILogroRepository } from '../../../domain/repositories/ILogroRepository';

export class LogrosUseCases {
  constructor(private logroRepository: ILogroRepository) {}

  async obtenerLogrosUsuario(usuarioId: string) {
    return this.logroRepository.obtenerLogrosUsuario(usuarioId);
  }

  async obtenerTodosLosLogros() {
    return this.logroRepository.obtenerTodosLosLogros();
  }

  async verificarYOtorgarLogro(usuarioId: string, condicion: string) {
    // 1. Obtener el logro asociado a esta condición
    const logro = await this.logroRepository.obtenerLogroPorCondicion(condicion);
    if (!logro) return;

    // 2. Comprobar si el usuario ya lo tiene
    const logrosUsuario = await this.logroRepository.obtenerLogrosUsuario(usuarioId);
    if (logrosUsuario.some((lu) => lu.logroId === logro.id)) {
      return; // Ya lo tiene
    }

    // 3. Verificar si cumple la condición
    const cumple = await this.logroRepository.verificarCondicionLogro(usuarioId, condicion);
    if (cumple) {
      await this.logroRepository.otorgarLogro(usuarioId, logro.id);
      // Aquí se podría emitir un evento o notificación si existiera un event bus
    }
  }
}
