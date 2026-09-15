import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export class StaticCategoryProvider implements MerchandisingProvider {
  readonly name = 'Nakama Shop'

  async searchProducts(query: string, limit: number = 20, _fallbackImg?: string): Promise<MerchandisingItem[]> {
    const title = query.replace(/anime figure manga/gi, '').trim().toLowerCase()
    
    try {
      const items = await prisma.merchandisingItem.findMany({
        where: {
          animeTitulo: {
            contains: title,
            mode: 'insensitive'
          }
        },
        take: limit
      })

      // Mapear al tipo esperado si es necesario, Prisma devuelve los campos correctos.
      return items.map(item => ({
        titulo: item.titulo,
        precio: item.precio || '',
        imagen: item.imagenUrl || '',
        url: item.url,
        tienda: item.tienda || '',
        categoria: item.categoria as any
      }))
    } catch (error) {
      console.error('[StaticCategoryProvider] DB fetch error:', error)
      return []
    }
  }
}
