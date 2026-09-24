import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export class JikanSyncService {
  /**
   * Sincroniza los animes actualmente en emisión (Temporada Actual) desde Jikan API.
   */
  async syncTemporadaActual(): Promise<{ agregados: number; actualizados: number }> {
    console.log('[JikanSyncService] Iniciando sincronización de temporada actual...')
    
    let page = 1
    let hasNextPage = true
    let agregados = 0
    let actualizados = 0

    try {
      while (hasNextPage) {
        // Pausar 1 segundo entre peticiones para respetar rate limit de Jikan (3 requests / seg)
        await new Promise(r => setTimeout(r, 1000))

        console.log(`[JikanSyncService] Fetching página ${page}...`)
        const res = await fetch(`https://api.jikan.moe/v4/seasons/now?page=${page}`)
        
        if (!res.ok) {
          throw new Error(`Jikan API Error: ${res.status} ${res.statusText}`)
        }

        const data: any = await res.json()
        const animes = data.data || []
        const pagination = data.pagination

        for (const item of animes) {
          const externalId = item.mal_id.toString()
          
          // Formatear datos
          const titulo = item.title_english || item.title
          const tituloJapones = item.title_japanese || ''
          const imagenUrl = item.images?.webp?.large_image_url || item.images?.jpg?.large_image_url || null
          const sinopsis = item.synopsis || null
          const estadoEmision = item.status || 'Currently Airing'
          const episodios = item.episodes || null
          const duracionMin = parseInt(item.duration?.split(' ')[0]) || null
          const temporada = item.season || null
          const anio = item.year || null
          const tipo = item.type || 'TV'
          const estudio = item.studios?.[0]?.name || null
          
          // Verificar si existe
          const existente = await prisma.anime.findUnique({
            where: { externalId }
          })

          if (existente) {
            // Actualizar si hay nueva información (ej. nuevo episodio)
            await prisma.anime.update({
              where: { externalId },
              data: {
                estadoEmision,
                episodios,
                // Solo actualizar imagen si no había (para respetar personalizaciones de admin)
                ...( !existente.imagenUrl && imagenUrl ? { imagenUrl } : {} ),
                ...( !existente.sinopsis && sinopsis ? { sinopsis } : {} ),
              }
            })
            actualizados++
          } else {
            // Crear nuevo
            await prisma.anime.create({
              data: {
                externalId,
                titulo,
                tituloJapones,
                imagenUrl,
                sinopsis,
                estadoEmision,
                episodios,
                duracionMin,
                temporada,
                anio,
                tipo,
                estudio,
                calificacionPromedio: 0,
                totalResenas: 0,
                totalEnListas: 0
              }
            })
            agregados++
          }
        }

        hasNextPage = pagination?.has_next_page || false
        page++
      }

      console.log(`[JikanSyncService] Sincronización completada. Agregados: ${agregados}, Actualizados: ${actualizados}`)
      return { agregados, actualizados }

    } catch (error) {
      console.error('[JikanSyncService] Error crítico durante la sincronización:', error)
      throw error
    }
  }
}
