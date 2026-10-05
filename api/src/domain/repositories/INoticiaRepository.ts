export interface NoticiaDTO {
  id: string
  titulo: string
  resumen?: string | null
  contenido?: string | null
  imagenUrl?: string | null
  urlOrigen: string
  fuente: string
  fechaPublicacion: Date
  creadoEn: Date
}

export interface INoticiaRepository {
  getRecientes(limit: number): Promise<NoticiaDTO[]>
  getPopulares(): Promise<NoticiaDTO[]>
}
