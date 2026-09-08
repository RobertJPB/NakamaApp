import { Request, Response, NextFunction } from 'express'
import { container } from '../../infrastructure/container'
import { obtenerImagenProtegida } from '../../infrastructure/services/imageProxy'
import { prisma } from '../../infrastructure/database/prisma/client'

let upcomingCache = { data: null as any, lastFetch: 0 };
let schedulesCache = { data: null as any, lastFetch: 0 };

export class AnimeController {
  buscar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { busqueda, genero, demografia, temporada, anio, tipo, page = 1 } = req.query
      const resultado = await container.buscarAnimes.execute(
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

      // Enriquecer con notas MAL de la base de datos local
      let animesList: any[] = []
      if (Array.isArray(resultado)) {
        animesList = resultado
      } else if (resultado && (resultado as any).animes) {
        animesList = (resultado as any).animes
      }

      if (animesList && animesList.length > 0) {
        await container.animeRepo.enriquecerConCalificaciones(animesList)
      }

      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  detalle = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { externalId } = req.params // Changed from externalId
      const resultado = await container.obtenerDetalleAnime.execute(String(externalId))
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  populares = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, perPage = 22, genero, anio, tipo, demografia, temporada } = req.query
      const resultado = await container.animeService.obtenerPopulares(
        Number(page),
        Number(perPage),
        genero ? String(genero) : undefined,
        anio ? Number(anio) : undefined,
        tipo ? String(tipo) : undefined,
        demografia ? String(demografia) : undefined,
        temporada ? String(temporada) : undefined
      )

      // Enriquecer con notas MAL de la base de datos local
      if (resultado && resultado.length > 0) {
        await container.animeRepo.enriquecerConCalificaciones(resultado)
      }

      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  emision = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, perPage = 22 } = req.query
      const resultado = await container.animeService.obtenerEnEmision(
        Number(page),
        Number(perPage)
      )

      // Enriquecer con notas MAL de la base de datos local
      if (resultado && resultado.length > 0) {
        await container.animeRepo.enriquecerConCalificaciones(resultado)
      }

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
      const resultado = await container.animeService.buscarPersonajes(String(busqueda))
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  clearSynopsis = async (req: Request, res: Response, next: NextFunction) => {
    try {
      // 1. Limpiar sinopsis en la BD
      const animes = await prisma.anime.findMany({ select: { externalId: true } })
      await prisma.anime.updateMany({ data: { sinopsis: null } })

      // 2. Invalidar caché en memoria para cada anime (fuerza re-fetch con traducción)
      const { invalidateDetalleAnimeCache } = await import('../../application/usecases/anime/ObtenerDetalleAnime')
      for (const a of animes) {
        if (a.externalId) invalidateDetalleAnimeCache(a.externalId)
      }

      res.json({ 
        message: `Sinopsis limpiadas exitosamente. ${animes.length} animes actualizados. Caché en memoria invalidado.` 
      })
    } catch (err) {
      next(err)
    }
  }

  jikanUpcoming = async (req: Request, res: Response, _next: NextFunction) => {
    try {
      const now = Date.now();
      if (upcomingCache.data && (now - upcomingCache.lastFetch < 1000 * 60 * 10)) {
        return res.json(upcomingCache.data);
      }
      const resp = await fetch('https://api.jikan.moe/v4/anime?status=upcoming&order_by=popularity&sort=desc&limit=25');
      const json = await resp.json() as any;
      if (json && json.data) {
        upcomingCache.data = json;
        upcomingCache.lastFetch = now;
      }
      res.json(json);
    } catch (_e) {
      res.json(upcomingCache.data || { data: [] });
    }
  }

  jikanSchedules = async (req: Request, res: Response, _next: NextFunction) => {
    try {
      const now = Date.now();
      if (schedulesCache.data && (now - schedulesCache.lastFetch < 1000 * 60 * 10)) {
        return res.json(schedulesCache.data);
      }
      const resp = await fetch('https://api.jikan.moe/v4/schedules');
      const json = await resp.json() as any;
      if (json && json.data) {
        schedulesCache.data = json;
        schedulesCache.lastFetch = now;
      }
      res.json(json);
    } catch (_e) {
      res.json(schedulesCache.data || { data: [] });
    }
  }
}
