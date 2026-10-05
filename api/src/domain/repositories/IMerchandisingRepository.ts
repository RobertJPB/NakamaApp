import { MerchandisingItem, Prisma } from '@prisma/client'

export interface IMerchandisingRepository {
  buscar(q: string, categoria: string, anime: string, skip: number, take: number): Promise<MerchandisingItem[]>
  contar(q: string, categoria: string, anime: string): Promise<number>
  findByUrl(url: string): Promise<MerchandisingItem | null>
  create(data: Prisma.MerchandisingItemCreateInput): Promise<MerchandisingItem>
  update(id: string, data: Prisma.MerchandisingItemUpdateInput): Promise<MerchandisingItem>
  delete(id: string): Promise<void>
  findPorAnime(animeTitulo: string, categoria?: string, limit?: number): Promise<MerchandisingItem[]>
  findTendencias(): Promise<{ figuras: MerchandisingItem[]; mangas: MerchandisingItem[]; ropa: MerchandisingItem[] }>
}
