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

export type EvaluadorCondicion = (metricas: IMetricasUsuario) => Promise<boolean> | boolean

export const EVALUADORES_CONDICIONES_LOGROS: Record<string, EvaluadorCondicion> = {
  CUENTA_CREADA: () => true,
  PRIMER_ANIME: async (m) => (await m.totalAnimes()) >= 1,
  ANIMES_50: async (m) => (await m.totalAnimes()) >= 50,
  COMPLETADOS_20: async (m) => (await m.totalCompletados()) >= 20,
  COMPLETADOS_100: async (m) => (await m.totalCompletados()) >= 100,
  DROPPED_5: async (m) => (await m.totalAbandonados()) >= 5,
  VIENDO_MENOS_5: async (m) => {
    const viendo = await m.totalViendo()
    const total = await m.totalAnimes()
    return total > 0 && viendo < 5
  },
  PELICULAS_5: async (m) => (await m.totalPeliculas()) >= 5,
  PRIMER_MANGA: async (m) => (await m.totalMangas()) >= 1,
  PRIMERA_RESENA: async (m) => (await m.totalResenas()) >= 1,
  RESENAS_10: async (m) => (await m.totalResenas()) >= 10,
  RESENAS_BAJAS_3: async (m) => (await m.totalResenasBajas()) >= 3,
  RESENAS_ALTAS_3: async (m) => (await m.totalResenasAltas()) >= 3,
  SEGUIDORES_10: async (m) => (await m.totalSeguidores()) >= 10,
  SEGUIDORES_50: async (m) => (await m.totalSeguidores()) >= 50,
  SEGUIDORES_100: async (m) => (await m.totalSeguidores()) >= 100,
  PRIMERA_COMUNIDAD: async (m) => (await m.totalComunidades()) >= 1,
  COMUNIDADES_5: async (m) => (await m.totalComunidades()) >= 5,
  GENEROS_5: async (m) => (await m.totalGenerosDistintos()) >= 5,
  COMPLETADOS_3_SEMANA: async (m) => (await m.completadosUltimaSemana()) >= 3,
}

export class UsuarioLogros {
  private readonly evaluadores: Record<string, EvaluadorCondicion>

  constructor(
    private readonly usuarioId: string,
    private readonly logrosAdquiridos: LogroAsignadoProps[],
    evaluadoresPersonalizados?: Record<string, EvaluadorCondicion>
  ) {
    this.evaluadores = {
      ...EVALUADORES_CONDICIONES_LOGROS,
      ...evaluadoresPersonalizados,
    }
  }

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

    const evaluador = this.evaluadores[logro.condicion]
    if (!evaluador) {
      return false
    }

    return evaluador(metricas)
  }
}
