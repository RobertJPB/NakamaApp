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
  descripcion?: string | null
  imagenUrl?: string | null
  creadoEn?: Date
}

export interface IMetricasUsuario {
  totalAnimes(): Promise<number>
  totalCompletados(): Promise<number>
  totalAbandonados(): Promise<number>
  totalViendo(): Promise<number>
  totalPeliculas(): Promise<number>
  totalMangas(): Promise<number>
  totalResenas(): Promise<number>
  totalResenasBajas(): Promise<number>
  totalResenasAltas(): Promise<number>
  totalSeguidores(): Promise<number>
  totalComunidades(): Promise<number>
  totalGenerosDistintos(): Promise<number>
  completadosUltimaSemana(): Promise<number>
}

export class UsuarioLogros {
  constructor(
    private readonly usuarioId: string,
    private readonly logrosAdquiridos: LogroAsignadoProps[]
  ) {}

  tieneLogro(logroId: string): boolean {
    return this.logrosAdquiridos.some((l) => l.logroId === logroId)
  }

  async puedeDesbloquear(
    logro: LogroDefinicionProps,
    metricas: IMetricasUsuario
  ): Promise<boolean> {
    if (this.tieneLogro(logro.id)) {
      return false
    }

    switch (logro.condicion) {
      case 'CUENTA_CREADA':
        return true
      case 'PRIMER_ANIME':
        return (await metricas.totalAnimes()) >= 1
      case 'ANIMES_50':
        return (await metricas.totalAnimes()) >= 50
      case 'COMPLETADOS_20':
        return (await metricas.totalCompletados()) >= 20
      case 'COMPLETADOS_100':
        return (await metricas.totalCompletados()) >= 100
      case 'DROPPED_5':
        return (await metricas.totalAbandonados()) >= 5
      case 'VIENDO_MENOS_5': {
        const viendo = await metricas.totalViendo()
        const total = await metricas.totalAnimes()
        return total > 0 && viendo < 5
      }
      case 'PELICULAS_5':
        return (await metricas.totalPeliculas()) >= 5
      case 'PRIMER_MANGA':
        return (await metricas.totalMangas()) >= 1
      case 'PRIMERA_RESENA':
        return (await metricas.totalResenas()) >= 1
      case 'RESENAS_10':
        return (await metricas.totalResenas()) >= 10
      case 'RESENAS_BAJAS_3':
        return (await metricas.totalResenasBajas()) >= 3
      case 'RESENAS_ALTAS_3':
        return (await metricas.totalResenasAltas()) >= 3
      case 'SEGUIDORES_10':
        return (await metricas.totalSeguidores()) >= 10
      case 'SEGUIDORES_50':
        return (await metricas.totalSeguidores()) >= 50
      case 'SEGUIDORES_100':
        return (await metricas.totalSeguidores()) >= 100
      case 'PRIMERA_COMUNIDAD':
        return (await metricas.totalComunidades()) >= 1
      case 'COMUNIDADES_5':
        return (await metricas.totalComunidades()) >= 5
      case 'GENEROS_5':
        return (await metricas.totalGenerosDistintos()) >= 5
      case 'COMPLETADOS_3_SEMANA':
        return (await metricas.completadosUltimaSemana()) >= 3
      default:
        return false
    }
  }
}
