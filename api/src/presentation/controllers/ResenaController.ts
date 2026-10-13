import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { parsePagination } from '../middlewares/pagination'

import { CrearResena } from '../../application/usecases/resena/CrearResena'
import { CrearResenaPersonaje } from '../../application/usecases/contenido/CrearResenaPersonaje'
import { EliminarResena } from '../../application/usecases/resena/EliminarResena'
import { EditarResena } from '../../application/usecases/resena/EditarResena'
import { ToggleLikeResena } from '../../application/usecases/resena/ToggleLikeResena'
import {
  ObtenerResenasRecientes,
  BuscarResenas,
  ObtenerResenasPorAnime,
  ObtenerResenasPorUsuario,
} from '../../application/usecases/resena/ResenaQueryUseCases'

/**
 * SRP: solo maneja HTTP (parsear request, llamar caso de uso, devolver response).
 * DIP: depende únicamente de abstracciones de casos de uso (Capa de Aplicación).
 */
export class ResenaController {
  constructor(
    private obtenerResenasRecientes: ObtenerResenasRecientes,
    private buscarResenas: BuscarResenas,
    private obtenerResenasPorAnime: ObtenerResenasPorAnime,
    private obtenerResenasPorUsuario: ObtenerResenasPorUsuario,
    private crearResena: CrearResena,
    private crearResenaPersonaje: CrearResenaPersonaje,
    private editarResena: EditarResena,
    private eliminarResena: EliminarResena,
    private toggleLikeResena: ToggleLikeResena
  ) {}

  recientes = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { limit } = parsePagination(req.query as any, 8, 50)
      const resenas = await this.obtenerResenasRecientes.execute(limit)
      res.json(resenas)
    } catch (error) {
      next(error)
    }
  }

  buscar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const q = String(req.query.q ?? '').trim()
      const resenas = await this.buscarResenas.execute(q)
      res.json(resenas)
    } catch (error) {
      next(error)
    }
  }

  porAnime = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { animeId } = req.params
      const { page, limit } = parsePagination(req.query as any, 20, 50)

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

      const resena = await this.crearResena.execute({
        usuarioId: req.userId,
        animeId: req.body.animeId,
        calificacion: req.body.calificacion,
        contenido: req.body.contenido,
        contieneSpoiler: req.body.contieneSpoiler ?? false,
        esPublica: req.body.esPublica ?? true,
        fechaVisto: req.body.fechaVisto,
        etiquetas: req.body.etiquetas,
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
      await this.eliminarResena.execute({ resenaId: req.params.id, usuarioId: req.userId })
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
