import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import {
  ObtenerListaManga,
  ObtenerStatsManga,
  AgregarMangaALista,
  ActualizarMangaEnLista,
  EliminarMangaDeLista,
  ToggleFavoritoManga,
} from '../../application/usecases/biblioteca/BibliotecaMangaUseCases'

export class BibliotecaMangaController {
  constructor(
    private obtenerListaManga: ObtenerListaManga,
    private obtenerStatsManga: ObtenerStatsManga,
    private agregarMangaALista: AgregarMangaALista,
    private actualizarMangaEnLista: ActualizarMangaEnLista,
    private eliminarMangaDeLista: EliminarMangaDeLista,
    private toggleFavoritoManga: ToggleFavoritoManga
  ) {}

  getLista = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { usuarioId } = req.params
      const lista = await this.obtenerListaManga.execute(usuarioId)
      res.json({ lista })
    } catch (e: unknown) {
      next(e)
    }
  }

  getStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { usuarioId } = req.params
      const stats = await this.obtenerStatsManga.execute(usuarioId)
      res.json({ stats })
    } catch (e: unknown) {
      next(e)
    }
  }

  agregar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { mangaId, estado } = req.body
      const usuarioId = req.userId
      if (!usuarioId) throw new DomainError('No autorizado', 401)
      const upserted = await this.agregarMangaALista.execute({
        usuarioId,
        mangaId,
        estado,
      })
      res.json(upserted)
    } catch (e: unknown) {
      next(e)
    }
  }

  actualizar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { mangaId } = req.params
      const usuarioId = req.userId
      if (!usuarioId) throw new DomainError('No autorizado', 401)

      const upserted = await this.actualizarMangaEnLista.execute({
        usuarioId,
        mangaId,
        estados: req.body.estados,
        capitulosLeidos: req.body.capitulosLeidos,
        esPrivada: req.body.esPrivada,
        notasPrivadas: req.body.notasPrivadas,
      })
      res.json(upserted)
    } catch (e: unknown) {
      next(e)
    }
  }

  eliminar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { mangaId } = req.params
      const usuarioId = req.userId
      if (!usuarioId) throw new DomainError('No autorizado', 401)

      await this.eliminarMangaDeLista.execute(usuarioId, mangaId)
      res.json({ success: true })
    } catch (e: unknown) {
      next(e)
    }
  }

  toggleFavorito = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { mangaId } = req.params
      const usuarioId = req.userId
      if (!usuarioId) throw new DomainError('No autorizado', 401)

      const resultado = await this.toggleFavoritoManga.execute(usuarioId, mangaId)
      res.json({ success: true, ...resultado })
    } catch (e: unknown) {
      next(e)
    }
  }
}
