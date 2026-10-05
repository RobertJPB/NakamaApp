export interface LogroAsignadoProps {
  id: string
  logroId: string
  usuarioId: string
  desbloqueadoEn: Date
}

export interface LogroDefinicionProps {
  id: string
  nombre: string
  condicion: string
}

export class UsuarioLogros {
  constructor(
    private readonly usuarioId: string,
    private readonly logrosAdquiridos: LogroAsignadoProps[]
  ) {}

  tieneLogro(logroId: string): boolean {
    return this.logrosAdquiridos.some(l => l.logroId === logroId)
  }

  puedeDesbloquear(logro: LogroDefinicionProps): boolean {
    return !this.tieneLogro(logro.id)
  }
}
