import { Response, NextFunction } from 'express'
import { ICache } from "../../domain/cache/ICache";
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { ObtenerResenasRecientes } from "../../application/usecases/resena/ResenaUseCasesPrisma";
import { BuscarResenas } from "../../application/usecases/resena/ResenaUseCasesPrisma";
import { ObtenerResenasPorAnime } from "../../application/usecases/resena/ResenaUseCasesPrisma";
import { ObtenerResenasPorUsuario } from "../../application/usecases/resena/ResenaUseCasesPrisma";
import { ObtenerDetalleAnime } from "../../application/usecases/anime/ObtenerDetalleAnime";
import { IAnimeRepository } from "../../domain/repositories/IAnimeRepository";
import { CrearResena } from "../../application/usecases/resena/CrearResena";
import { LogrosUseCases } from "../../application/usecases/logros/LogrosUseCases";
import { CrearResenaPersonaje } from "../../application/usecases/contenido/CrearResenaPersonaje";
import { IResenaRepository } from "../../domain/repositories/IResenaRepository";
import { EliminarResena } from "../../application/usecases/resena/EliminarResena";
import { EditarResena } from "../../application/usecases/resena/EditarResena";
import { ToggleLikeResena } from "../../application/usecases/resena/ToggleLikeResena";

/**
 * SRP: solo maneja HTTP (parsear request, llamar caso de uso, devolver response)
 * DIP: usa el container, no instancia nada directamente
 */
export class ResenaController {
  constructor(private obtenerResenasRecientes: ObtenerResenasRecientes, private buscarResenas: BuscarResenas, private obtenerResenasPorAnime: ObtenerResenasPorAnime, private obtenerResenasPorUsuario: ObtenerResenasPorUsuario, private obtenerDetalleAnime: ObtenerDetalleAnime, private animeDataService: IAnimeRepository, private crearResena: CrearResena, private logrosUseCases: LogrosUseCases, private crearResenaPersonaje: CrearResenaPersonaje, private resenaDataService: IResenaRepository, private eliminarResena: EliminarResena, private animeCache: ICache<any>, private editarResena: EditarResena, private toggleLikeResena: ToggleLikeResena) {}

  recientes = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const limit = Number(req.query.limit) || 8
      const resenas = await this.obtenerResenasRecientes.execute(limit)

      res.json(resenas)
    } catch (error) {
      next(error)
    }
  }

  buscar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const q = String(req.query.q ?? '').trim()
      if (q.length < 2) return res.json([])

      const resenas = await this.buscarResenas.execute(q)

      res.json(resenas)
    } catch (error) {
      next(error)
    }
  }

  porAnime = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { animeId } = req.params
      const page = Number(req.query.page) || 1
      const limit = Number(req.query.limit) || 20

      const result = await this.obtenerResenasPorAnime.execute(animeId, page, limit)
      res.json(result)
    } catch (err) {
      next(err)
    }
  }

  porUsuario = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { usuarioId } = req.params
      const result = await this.obtenerResenasPorUsuario.execute(usuarioId, req.userId)
      res.json(result)
    } catch (err) {
      next(err)
    }
  }

  crear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)

      let animeIdEnDb = req.body.animeId
      let externalId = req.body.animeId
      // Si el frontend envía un ID de Kitsu (string), debemos asegurar que el anime exista
      if (animeIdEnDb && !animeIdEnDb.includes('-')) {
        // Si no es un UUID, asume que es externalId
        const { anime } = await this.obtenerDetalleAnime.execute(String(animeIdEnDb))
        animeIdEnDb = anime.id
        externalId = anime.externalId
      } else if (animeIdEnDb) {
        const anime = await this.animeDataService.findById(animeIdEnDb)
        if (anime) externalId = anime.externalId
      }

      const resena = await this.crearResena.execute({
        usuarioId: req.userId,
        animeId: animeIdEnDb,
        calificacion: req.body.calificacion,
        contenido: req.body.contenido,
        contieneSpoiler: req.body.contieneSpoiler ?? false,
        esPublica: req.body.esPublica ?? true,
        fechaVisto: req.body.fechaVisto,
        etiquetas: req.body.etiquetas,
        animeExternalId: externalId,
      })

      import('../../application/services/EvaluadorLogrosService').then(({ evaluadorLogros }) => {
        evaluadorLogros.evaluarLogros(req.userId!, this.logrosUseCases)
      })

      res.status(201).json(resena)
    } catch (err) {
      next(err)
    }
  }

  crearPersonaje = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resena = await this.crearResenaPersonaje.execute({
        usuarioId: req.userId,
        personajeId: req.params.personajeId,
        animeId: req.body.animeId,
        calificacion: req.body.calificacion,
        contenido: req.body.contenido,
        contieneSpoiler: req.body.contieneSpoiler ?? false,
      })
      res.status(201).json(resena)
    } catch (err) {
      next(err)
    }
  }

  eliminar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resena = await this.resenaDataService.findById(req.params.id)
      await this.eliminarResena.execute({ resenaId: req.params.id, usuarioId: req.userId })

      if (resena?.animeId) {
        const anime = await this.animeDataService.findById(resena.animeId)
        if (anime) this.animeCache.delete(`detalle_exec_${anime.externalId}`)
      }

      res.json({ mensaje: 'Reseña eliminada correctamente' })
    } catch (err) {
      next(err)
    }
  }

  editar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resena = await this.editarResena.execute({
        resenaId: req.params.id,
        usuarioId: req.userId,
        calificacion: req.body.calificacion,
        contenido: req.body.contenido,
        contieneSpoiler: req.body.contieneSpoiler,
        esPublica: req.body.esPublica,
        etiquetas: req.body.etiquetas,
      })

      if (resena?.animeId) {
        const anime = await this.animeDataService.findById(resena.animeId)
        if (anime) this.animeCache.delete(`detalle_exec_${anime.externalId}`)
      }

      res.json(resena)
    } catch (err) {
      next(err)
    }
  }

  toggleLike = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resultado = await this.toggleLikeResena.execute({
        usuarioId: req.userId,
        resenaId: req.params.id,
      })
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }
}
