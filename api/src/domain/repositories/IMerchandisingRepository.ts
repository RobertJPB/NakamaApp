export interface MerchandisingItemEntity {
  id: string
  titulo: string
  precio?: string | null
  imagenUrl?: string | null
  url: string
  tienda?: string | null
  categoria?: string | null
  animeTitulo: string
  clicks?: number | null
  creadoEn: Date
  actualizadoEn: Date
}

export interface MerchandisingCreateDTO {
  titulo: string
  precio?: string
  imagenUrl?: string
  url: string
  tienda?: string
  categoria?: string
  animeTitulo: string
}

export interface MerchandisingUpdateDTO extends Partial<MerchandisingCreateDTO> {
  clicks?: number | { increment: number }
}

export interface IMerchandisingRepository {
  buscar(
    q: string,
    categoria: string,
    anime: string,
    skip: number,
    take: number
  ): Promise<MerchandisingItemEntity[]>
  contar(q: string, categoria: string, anime: string): Promise<number>
  findByUrl(url: string): Promise<MerchandisingItemEntity | null>
  create(data: MerchandisingCreateDTO): Promise<MerchandisingItemEntity>
  update(id: string, data: MerchandisingUpdateDTO): Promise<MerchandisingItemEntity>
  delete(id: string): Promise<void>
  findPorAnime(
    animeTitulo: string,
    categoria?: string,
    limit?: number
  ): Promise<MerchandisingItemEntity[]>
  findTendencias(): Promise<{
    figuras: MerchandisingItemEntity[]
    mangas: MerchandisingItemEntity[]
    ropa: MerchandisingItemEntity[]
  }>
}
