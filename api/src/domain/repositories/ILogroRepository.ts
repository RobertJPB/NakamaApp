export interface ILogroRepository {
  obtenerLogrosUsuario(usuarioId: string): Promise<any[]>;
  obtenerTodosLosLogros(): Promise<any[]>;
  otorgarLogro(usuarioId: string, logroId: string): Promise<void>;
  verificarCondicionLogro(usuarioId: string, condicion: string): Promise<boolean>;
  obtenerLogroPorCondicion(condicion: string): Promise<any | null>;
}
