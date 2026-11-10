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
import { obtenerHorarioAniList } from '../../infrastructure/external/anilist/AniListScheduleFetcher'
import { obtenerListasMood } from '../../infrastructure/external/anilist/AniListMoodFetcher'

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
    const FALLBACK: Record<
      string,
      Array<{
        mal_id: number
        title: string
        images: { jpg: { image_url: string } }
        score: number
        broadcast: { time: string }
        genres: Array<{ name: string }>
        synopsis: string
      }>
    > = {
      monday: [
        {
          mal_id: 21,
          title: 'One Piece',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/6/73245.jpg' } },
          score: 9.09,
          broadcast: { time: '09:30' },
          genres: [{ name: 'Action' }, { name: 'Adventure' }],
          synopsis:
            'Monkey D. Luffy viaja por los mares para encontrar el tesoro más grande del mundo: el One Piece.',
        },
        {
          mal_id: 52991,
          title: 'Jujutsu Kaisen',
          images: {
            jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1171/109222.jpg' },
          },
          score: 8.71,
          broadcast: { time: '23:30' },
          genres: [{ name: 'Action' }, { name: 'Fantasy' }],
          synopsis:
            'Yuji Itadori se convierte en anfitrión del rey de los malditos para proteger a los inocentes.',
        },
        {
          mal_id: 38000,
          title: 'My Hero Academia',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/10/78745.jpg' } },
          score: 7.86,
          broadcast: { time: '17:30' },
          genres: [{ name: 'Action' }, { name: 'School' }],
          synopsis:
            'Izuku Midoriya sueña con ser héroe en un mundo donde casi todos tienen superpoderes.',
        },
      ],
      tuesday: [
        {
          mal_id: 269,
          title: 'Bleach: TYBW',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/3/40451.jpg' } },
          score: 9.1,
          broadcast: { time: '23:00' },
          genres: [{ name: 'Action' }, { name: 'Supernatural' }],
          synopsis:
            'El arco final de Bleach: los Quincy declaran la guerra al mundo de los Shinigami.',
        },
        {
          mal_id: 41467,
          title: 'Mushoku Tensei II',
          images: {
            jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1079/138188.jpg' },
          },
          score: 8.57,
          broadcast: { time: '22:00' },
          genres: [{ name: 'Adventure' }, { name: 'Fantasy' }],
          synopsis:
            'Rudeus Greyrat continúa su viaje en otro mundo buscando reunirse con su familia.',
        },
        {
          mal_id: 34134,
          title: 'One Punch Man Season 2',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1806/99727.jpg' } },
          score: 7.41,
          broadcast: { time: '01:35' },
          genres: [{ name: 'Action' }, { name: 'Comedy' }],
          synopsis:
            'Saitama y Genos continúan su trabajo como héroes profesionales mientras enfrentan una nueva amenaza.',
        },
        {
          mal_id: 37430,
          title: 'Tensei shitara Slime Datta Ken',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1072/95254.jpg' } },
          score: 8.16,
          broadcast: { time: '23:00' },
          genres: [{ name: 'Action' }, { name: 'Fantasy' }],
          synopsis: 'Un oficinista renace en otro mundo como un slime con habilidades únicas.',
        },
      ],
      wednesday: [
        {
          mal_id: 38422,
          title: 'Demon Slayer',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1286/99889.jpg' } },
          score: 8.7,
          broadcast: { time: '23:15' },
          genres: [{ name: 'Action' }, { name: 'Historical' }],
          synopsis:
            'Tanjiro busca la cura para su hermana convertida en demonio mientras enfrenta criaturas sobrenaturales.',
        },
        {
          mal_id: 5114,
          title: 'Fullmetal Alchemist: Brotherhood',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1223/96541.jpg' } },
          score: 9.11,
          broadcast: { time: '17:00' },
          genres: [{ name: 'Action' }, { name: 'Drama' }],
          synopsis:
            'Dos hermanos alquimistas buscan la Piedra Filosofal para recuperar sus cuerpos perdidos.',
        },
        {
          mal_id: 43065,
          title: 'Tokyo Revengers',
          images: {
            jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1839/114474.jpg' },
          },
          score: 7.94,
          broadcast: { time: '02:08' },
          genres: [{ name: 'Action' }, { name: 'Drama' }],
          synopsis:
            'Takemichi viaja 12 años al pasado para salvar a su ex-novia cambiando la pandilla Tokyo Manji.',
        },
        {
          mal_id: 48583,
          title: 'Chainsaw Man',
          images: {
            jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1521/134255.jpg' },
          },
          score: 8.53,
          broadcast: { time: '00:00' },
          genres: [{ name: 'Action' }, { name: 'Horror' }],
          synopsis:
            'Denji vive para pagar las deudas de su padre muerto hasta que se fusiona con su demonio mascota.',
        },
      ],
      thursday: [
        {
          mal_id: 1535,
          title: 'Death Note',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/9/9453.jpg' } },
          score: 9.0,
          broadcast: { time: '20:00' },
          genres: [{ name: 'Mystery' }, { name: 'Psychological' }],
          synopsis:
            'Light Yagami usa un cuaderno sobrenatural para convertirse en el dios de un nuevo mundo.',
        },
        {
          mal_id: 49387,
          title: 'Solo Leveling',
          images: {
            jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1823/149734.jpg' },
          },
          score: 8.4,
          broadcast: { time: '23:30' },
          genres: [{ name: 'Action' }, { name: 'Fantasy' }],
          synopsis:
            'Sung Jinwoo, el cazador más débil, descubre un sistema misterioso que lo hace crecer sin límite.',
        },
      ],
      friday: [
        {
          mal_id: 16498,
          title: 'Attack on Titan',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/10/47347.jpg' } },
          score: 9.08,
          broadcast: { time: '22:00' },
          genres: [{ name: 'Action' }, { name: 'Drama' }],
          synopsis:
            'La humanidad sobrevive dentro de murallas que los protegen de los gigantes devoradores de hombres.',
        },
        {
          mal_id: 48583,
          title: 'Chainsaw Man',
          images: {
            jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1521/134255.jpg' },
          },
          score: 8.53,
          broadcast: { time: '00:00' },
          genres: [{ name: 'Action' }, { name: 'Horror' }],
          synopsis:
            'Denji vive para pagar las deudas de su padre muerto hasta que se fusiona con su demonio mascota.',
        },
      ],
      saturday: [
        {
          mal_id: 52305,
          title: 'Dragon Ball Daima',
          images: {
            jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1630/148706.jpg' },
          },
          score: 7.55,
          broadcast: { time: '18:00' },
          genres: [{ name: 'Action' }, { name: 'Adventure' }],
          synopsis:
            'Goku y sus amigos son convertidos en niños por un plan misterioso y deben recuperar su forma.',
        },
        {
          mal_id: 30276,
          title: 'One Punch Man',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/12/76049.jpg' } },
          score: 8.62,
          broadcast: { time: '01:00' },
          genres: [{ name: 'Action' }, { name: 'Comedy' }],
          synopsis:
            'Saitama derrota a cualquier enemigo de un solo golpe y busca desesperadamente un rival de verdad.',
        },
      ],
      sunday: [
        {
          mal_id: 1,
          title: 'Cowboy Bebop',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/4/19644.jpg' } },
          score: 8.78,
          broadcast: { time: '22:30' },
          genres: [{ name: 'Action' }, { name: 'Space' }],
          synopsis:
            'Un grupo de cazarrecompensas recorre el sistema solar en busca de criminales en su nave Bebop.',
        },
        {
          mal_id: 11061,
          title: 'Hunter x Hunter (2011)',
          images: { jpg: { image_url: 'https://cdn.myanimelist.net/images/anime/1337/99013.jpg' } },
          score: 9.05,
          broadcast: { time: '10:00' },
          genres: [{ name: 'Action' }, { name: 'Adventure' }],
          synopsis:
            'Gon Freecss busca a su padre, el legendario Hunter Ging, convirtiéndose él mismo en Hunter.',
        },
      ],
    }

    const day = (req.params.day || 'monday').toLowerCase()
    const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    if (!validDays.includes(day)) return res.status(400).json({ data: [] })

    try {
      const cacheKey = `schedules:v2:${day}`
      const cached = await this.animeCache.get(cacheKey)
      if (cached) return res.json({ data: cached, source: 'cache' })

      // Fuente principal: AniList (emisiones reales de la semana actual). Jikan queda como respaldo.
      const horario = await obtenerHorarioAniList(day).catch(() => [])
      if (horario.length > 0) {
        await this.animeCache.set(cacheKey, horario)
        return res.json({ data: horario, source: 'anilist' })
      }

      const resp = await jikanBreaker.execute(async () => {
        const r = await fetch(`https://api.jikan.moe/v4/schedules?filter=${day}&limit=25`, {
          signal: AbortSignal.timeout(6000),
        })
        if (!r.ok) throw new Error(`Jikan HTTP ${r.status}`)
        return r
      })
      const json = (await resp.json()) as { data?: Array<{ score?: number }> }

      if (json?.data && json.data.length > 0) {
        // Sort by score descending for most relevant first
        const sorted = [...json.data].sort((a, b) => (b.score || 0) - (a.score || 0))
        await this.animeCache.set(cacheKey, sorted)
        return res.json({ data: sorted, source: 'jikan' })
      }

      // Jikan responded but with no data or error — use fallback
      return res.json({ data: FALLBACK[day] || [], source: 'fallback' })
    } catch {
      return res.json({ data: FALLBACK[day] || [], source: 'fallback' })
    }
  }

  /** Listas temáticas por estado de ánimo, con los datos de cada anime traídos de AniList */
  moods = async (_req: Request, res: Response, _next: NextFunction) => {
    try {
      const cacheKey = 'moods:v1'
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
