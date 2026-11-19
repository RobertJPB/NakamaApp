import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { ObtenerDetalleAnime } from '../../application/usecases/anime/ObtenerDetalleAnime'
import { AgregarALista } from '../../application/usecases/biblioteca/AgregarALista'
import { EliminarDeLista } from '../../application/usecases/biblioteca/EliminarDeLista'
import {
  ObtenerListaBiblioteca,
  VerificarColaborador,
  ToggleFavoritoBiblioteca,
} from '../../application/usecases/biblioteca/BibliotecaUseCases'

export class BibliotecaController {
  constructor(
    private obtenerListaBiblioteca: ObtenerListaBiblioteca,
    private toggleFavoritoBiblioteca: ToggleFavoritoBiblioteca,
    private verificarColaboradorUseCase: VerificarColaborador,
    private agregarALista: AgregarALista,
    private eliminarDeLista: EliminarDeLista,
    private obtenerDetalleAnime?: ObtenerDetalleAnime
  ) {}

  getLista = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.params.usuarioId
      const resultado = await this.obtenerListaBiblioteca.execute(targetUserId)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  getStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.params.usuarioId
      const resultado = await this.obtenerListaBiblioteca.execute(targetUserId)
      const entradas = resultado.lista || []

      const conteoPorEstado: Record<string, number> = {}
      let totalEpisodiosVistos = 0
      let favoritos = 0

      for (const entrada of entradas) {
        for (const estado of entrada.estados ?? []) {
          conteoPorEstado[estado] = (conteoPorEstado[estado] ?? 0) + 1
        }
        totalEpisodiosVistos += entrada.episodiosVistos ?? 0
        if (entrada.esFavorito) favoritos++
      }

      res.json({
        usuarioId: targetUserId,
        stats: {
          totalAnimes: entradas.length,
          totalEpisodiosVistos,
          favoritos,
          conteoPorEstado,
        },
      })
    } catch (err) {
      next(err)
    }
  }

  /**
   * La web manda el externalId (MAL, solo dígitos) y las entradas de la lista guardan el id
   * interno del anime (uuid): se traduce antes de tocar la biblioteca.
   */
  private async resolverAnimeId(animeId: string): Promise<string> {
    if (this.obtenerDetalleAnime && animeId && !animeId.includes('-')) {
      const { anime } = await this.obtenerDetalleAnime.execute(String(animeId))
      return anime.id
    }
    return animeId
  }

  toggleFavorito = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const animeId = await this.resolverAnimeId(req.params.animeId)
      const resultado = await this.toggleFavoritoBiblioteca.execute(animeId, req.userId)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  agregar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { estado, episodiosVistos, esPrivada, notasPrivadas, propietarioId } = req.body

      let targetUserId = req.userId
      if (propietarioId && propietarioId !== req.userId) {
        await this.verificarColaboradorUseCase.execute(req.userId, propietarioId, estado)
        targetUserId = propietarioId
      }

      const animeIdEnDb = await this.resolverAnimeId(req.body.animeId)

      const entrada = await this.agregarALista.execute({
        usuarioId: targetUserId,
        animeId: animeIdEnDb,
        estado,
        episodiosVistos,
        esPrivada,
        notasPrivadas,
      })

      res.status(201).json(entrada)
    } catch (err) {
      next(err)
    }
  }

  actualizar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const targetUserId = req.userId

      const animeIdEnDb = await this.resolverAnimeId(req.params.animeId)

      const entrada = await this.agregarALista.execute({
        usuarioId: targetUserId,
        animeId: animeIdEnDb,
        ...req.body,
      })

      res.json(entrada)
    } catch (err) {
      next(err)
    }
  }

  eliminar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { propietarioId } = req.body
      let targetUserId = req.userId

      if (propietarioId && propietarioId !== req.userId) {
        await this.verificarColaboradorUseCase.execute(req.userId, propietarioId)
        targetUserId = propietarioId
      }

      const animeIdEnDb = await this.resolverAnimeId(req.params.animeId)

      await this.eliminarDeLista.execute({ usuarioId: targetUserId, animeId: animeIdEnDb })
      res.json({ mensaje: 'Anime eliminado de la biblioteca' })
    } catch (err) {
      next(err)
    }
  }
}
