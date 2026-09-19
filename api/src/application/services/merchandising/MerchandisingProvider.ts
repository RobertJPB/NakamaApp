export interface MerchandisingItem {
  id?: string           // Solo presente en items que vienen de la BD (no en los generados dinámicamente)
  titulo: string
  precio: string
  imagen: string
  url: string
  tienda: string
  tipoCss?: string
  categoria?: 'mangas' | 'posters' | 'figuras' | 'ropa'
}

export interface MerchandisingProvider {
  /**
   * Nombre de la tienda proveedora (ej. Amazon, eBay)
   */
  readonly name: string

  /**
   * Busca productos dado un título de anime y devuelve una lista
   * @param query Título o término de búsqueda (ej. "Naruto figure")
   * @param limit Límite aproximado de resultados deseados
   */
  searchProducts(query: string, limit?: number, fallbackImg?: string): Promise<MerchandisingItem[]>
}
