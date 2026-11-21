import { Request, Response, NextFunction } from 'express'
import { obtenerImagenProtegida } from '../../infrastructure/services/imageProxy'
import { parsePagination } from '../middlewares/pagination'
import { BuscarAnimes } from '../../application/usecases/anime/BuscarAnimes'
import { ObtenerDetalleAnime } from '../../application/usecases/anime/ObtenerDetalleAnime'
import {
  ObtenerAnimesPopulares,
  ObtenerAnimesEnEmision,
  LimpiarSinopsisAnimes,
} from '../../application/usecases/anime/AnimeCatalogUseCases'
import { IAnimeExternalService } from '../../application/interfaces/IAnimeExternalService'
import { ICache } from '../../domain/cache/ICache'
import { jikanBreaker } from '../../infrastructure/resilience/CircuitBreaker'
import { obtenerListasMood } from '../../infrastructure/external/kitsu/KitsuMoodFetcher'
import { obtenerHorarioKitsu } from '../../infrastructure/external/kitsu/KitsuScheduleFetcher'

// Último horario real obtenido por día; sobrevive a que caduque la caché
const ultimoHorarioBueno = new Map<string, unknown[]>()

export class AnimeController {
  constructor(
    private buscarAnimes: BuscarAnimes,
    private obtenerDetalleAnime: ObtenerDetalleAnime,
    private obtenerAnimesPopulares: ObtenerAnimesPopulares,
    private obtenerAnimesEnEmision: ObtenerAnimesEnEmision,
    private limpiarSinopsisAnimes: LimpiarSinopsisAnimes,
    private animeService: IAnimeExternalService,
    private animeCache: ICache<string, unknown>
  ) {}

  buscar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { busqueda, genero, demografia, temporada, anio, tipo, page = 1 } = req.query
      const resultado = await this.buscarAnimes.execute(
        {
          busqueda: busqueda as string,
          genero: genero as string,
          demografia: demografia as string,
          temporada: temporada as string,
          anio: anio ? Number(anio) : undefined,
          tipo: tipo as string,
        },
        Number(page)
      )

      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  detalle = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { externalId } = req.params
      const resultado = await this.obtenerDetalleAnime.execute(String(externalId))
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  populares = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = parsePagination(req.query, 22, 50)
      const { genero, anio, tipo, demografia, temporada } = req.query
      const resultado = await this.obtenerAnimesPopulares.execute({
        page,
        perPage: limit,
        genero: genero ? String(genero) : undefined,
        anio: anio ? Number(anio) : undefined,
        tipo: tipo ? String(tipo) : undefined,
        demografia: demografia ? String(demografia) : undefined,
        temporada: temporada ? String(temporada) : undefined,
      })

      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  emision = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = parsePagination(req.query, 22, 50)
      const resultado = await this.obtenerAnimesEnEmision.execute({
        page,
        perPage: limit,
      })

      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  proxyImage = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const url = req.query.url as string
      if (!url) return res.status(400).json({ error: 'URL es requerida' })

      const { buffer, contentType } = await obtenerImagenProtegida(url)

      res.setHeader('Content-Type', contentType || 'image/jpeg')
      res.setHeader('Access-Control-Allow-Origin', '*')
      res.setHeader('Cache-Control', 'public, max-age=31536000')
      res.send(buffer)
    } catch (err) {
      next(err)
    }
  }

  personajes = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { busqueda } = req.query
      if (!busqueda) return res.json([])
      const resultado = await this.animeService.buscarPersonajes(String(busqueda))
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  clearSynopsis = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const resultado = await this.limpiarSinopsisAnimes.execute()
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  jikanUpcoming = async (req: Request, res: Response, _next: NextFunction) => {
    try {
      const cached = await this.animeCache.get('upcoming')
      if (cached) {
        return res.json(cached)
      }

      const resp = await jikanBreaker.execute(async () => {
        const r = await fetch(
          'https://api.jikan.moe/v4/anime?status=upcoming&order_by=popularity&sort=desc&limit=25',
          { signal: AbortSignal.timeout(4000) }
        )
        if (!r.ok) throw new Error(`Jikan HTTP ${r.status}`)
        return r
      })

      const json = (await resp.json()) as { data?: unknown[] }
      if (json && json.data) {
        await this.animeCache.set('upcoming', json)
      }
      res.json(json)
    } catch {
      res.json({ data: [] })
    }
  }

  jikanSchedules = async (req: Request, res: Response, _next: NextFunction) => {
    try {
      const cached = await this.animeCache.get('schedules')
      if (cached) {
        return res.json(cached)
      }

      const resp = await jikanBreaker.execute(async () => {
        const r = await fetch('https://api.jikan.moe/v4/schedules', {
          signal: AbortSignal.timeout(4000),
        })
        if (!r.ok) throw new Error(`Jikan HTTP ${r.status}`)
        return r
      })

      const json = (await resp.json()) as { data?: unknown[] }
      if (json && json.data) {
        await this.animeCache.set('schedules', json)
      }
      res.json(json)
    } catch {
      res.json({ data: [] })
    }
  }
  jikanScheduleByDay = async (req: Request, res: Response, _next: NextFunction) => {
    const day = (req.params.day || 'monday').toLowerCase()
    const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    if (!validDays.includes(day)) return res.status(400).json({ data: [] })

    try {
      // v3: las versiones anteriores pueden contener datos de AniList
      const cacheKey = `schedules:v3:${day}`
      const cached = await this.animeCache.get(cacheKey)
      if (cached) return res.json({ data: cached, source: 'cache' })

      const resp = await jikanBreaker.execute(async () => {
        const r = await fetch(`https://api.jikan.moe/v4/schedules?filter=${day}&limit=25`, {
          signal: AbortSignal.timeout(6000),
        })
        if (!r.ok) throw new Error(`Jikan HTTP ${r.status}`)
        return r
      })
      const json = (await resp.json()) as { data?: Array<{ score?: number }> }

      if (json?.data && json.data.length > 0) {
        const sorted = [...json.data].sort((a, b) => (b.score || 0) - (a.score || 0))
        await this.animeCache.set(cacheKey, sorted)
        ultimoHorarioBueno.set(day, sorted)
        return res.json({ data: sorted, source: 'jikan' })
      }
      return this.responderHorarioNoDisponible(res, day)
    } catch {
      return this.responderHorarioNoDisponible(res, day)
    }
  }

  /**
   * Si Jikan falla (caída, límite de peticiones...) se sirve el último horario real
   * conocido y, si no hay ninguno, el de Kitsu. Nunca una lista inventada.
   */
  private async responderHorarioNoDisponible(res: Response, day: string) {
    const ultimo = ultimoHorarioBueno.get(day)
    if (ultimo) return res.json({ data: ultimo, source: 'stale' })
    try {
      const kitsu = await obtenerHorarioKitsu(day)
      if (kitsu.length > 0) return res.json({ data: kitsu, source: 'kitsu' })
    } catch {
      // sin respaldo disponible
    }
    return res.status(503).json({ data: [], error: 'El horario no está disponible ahora mismo' })
  }

  /** Listas temáticas por estado de ánimo, con los datos de cada anime traídos de Kitsu */
  moods = async (_req: Request, res: Response, _next: NextFunction) => {
    try {
      const cacheKey = 'moods:v6' // v6: sin descripciones
      const cached = await this.animeCache.get(cacheKey)
      if (cached) return res.json({ moods: cached })

      const moods = await obtenerListasMood()
      await this.animeCache.set(cacheKey, moods)
      return res.json({ moods })
    } catch {
      return res.status(503).json({ moods: [], error: 'No se pudieron cargar las listas por estado de ánimo' })
    }
  }
}
