import { ILogger, NoopLogger } from '../../../ports/ILogger'
import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider'
import { IMerchandisingRepository } from '../../../../domain/repositories/IMerchandisingRepository'

export class StaticCategoryProvider implements MerchandisingProvider {
  readonly name = 'Nakama Shop'
  private readonly logger: ILogger

  constructor(
    private merchandisingRepo?: IMerchandisingRepository,
    logger?: ILogger
  ) {
    this.logger = logger || new NoopLogger()
  }

  async searchProducts(
    query: string,
    limit: number = 20,
    _fallbackImg?: string
  ): Promise<MerchandisingItem[]> {
    const title = query
      .replace(/anime figure manga/gi, '')
      .trim()
      .toLowerCase()

    // Usamos las primeras dos palabras como base para encontrar franquicias (ej: "Attack on" de "Attack on Titan Season 2")
    const baseWords = title.split(' ').slice(0, 2).join(' ')

    try {
      if (!this.merchandisingRepo) {
        return []
      }
      const items = await this.merchandisingRepo.findPorAnime(baseWords, undefined, limit * 2)

      // Filtramos en memoria para asegurar que haya una coincidencia razonable bidireccional
      // Ej: "Attack on Titan" incluye a "Attack on Titan", y "Attack on Titan Season 2" incluye a "Attack on Titan"
      const filteredItems = items
        .filter((item) => {
          const dbTitle = item.animeTitulo.toLowerCase()
          return dbTitle.includes(title) || title.includes(dbTitle)
        })
        .slice(0, limit)

      // Mapear al tipo esperado si es necesario, Prisma devuelve los campos correctos.
      return filteredItems.map((item) => ({
        id: item.id, // Pasar el ID de BD para que los admins puedan editar
        titulo: item.titulo,
        precio: item.precio || '',
        imagen: item.imagenUrl || '',
        url: item.url,
        tienda: item.tienda || '',
        categoria: item.categoria as MerchandisingItem['categoria'],
      }))
    } catch (error) {
      this.logger.error({ err: error }, '[StaticCategoryProvider] DB fetch error:')
      return []
    }
  }
}
