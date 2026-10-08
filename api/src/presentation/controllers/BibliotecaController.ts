import { Request, Response, NextFunction } from 'express'
import { ICache } from '../../domain/cache/ICache'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { IBibliotecaRepository } from '../../domain/repositories/IBibliotecaRepository'
import { ObtenerDetalleAnime } from '../../application/usecases/anime/ObtenerDetalleAnime'
import { AgregarALista } from '../../application/usecases/biblioteca/AgregarALista'
import { IAnimeRepository } from '../../domain/repositories/IAnimeRepository'
import { LogrosUseCases } from '../../application/usecases/logros/LogrosUseCases'
import { EliminarDeLista } from '../../application/usecases/biblioteca/EliminarDeLista'
import { AnimeDetalleCompletoDTO } from '../../application/dto/anime/AnimeDetalleDTO'

export class BibliotecaController {
  constructor(
    private bibliotecaRepo: IBibliotecaRepository,
    private obtenerDetalleAnime: ObtenerDetalleAnime,
    private agregarALista: AgregarALista,
    private animeDataService: IAnimeRepository,
    private animeCache: ICache<string, AnimeDetalleCompletoDTO>,
    private logrosUseCases: LogrosUseCases,
    private eliminarDeLista: EliminarDeLista
  ) {}

  getLista = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.params.usuarioId
      const resultado = await this.bibliotecaRepo.obtenerLista(targetUserId)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  getColumnas = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.params.usuarioId
      const resultado = await this.bibliotecaRepo.obtenerColumnas(targetUserId)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  guardarColumna = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.params
      await this.bibliotecaRepo.guardarColumna(columnaId, req.userId)
      res.json({ message: 'Lista guardada correctamente' })
    } catch (err) {
      next(err)
    }
  }

  quitarColumnaGuardada = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.params
      await this.bibliotecaRepo.quitarColumnaGuardada(columnaId, req.userId)
      res.json({ message: 'Lista removida de guardados' })
    } catch (err) {
      next(err)
    }
  }

  generarInvite = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.params
      const inviteUrl = await this.bibliotecaRepo.generarInvite(columnaId, req.userId)
      res.json({ url: inviteUrl })
    } catch (err) {
      next(err)
    }
  }

  aceptarInvite = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.body
      await this.bibliotecaRepo.aceptarInvite(columnaId, req.userId)
      res.json({ mensaje: 'Invitación aceptada correctamente' })
    } catch (err) {
      next(err)
    }
  }

  crearColumna = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const nueva = await this.bibliotecaRepo.crearColumna(req.userId, req.body)
      res.status(201).json(nueva)
    } catch (err) {
      next(err)
    }
  }

  actualizarColumna = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const actualizada = await this.bibliotecaRepo.actualizarColumna(
        req.params.columnaId,
        req.userId,
        req.body
      )
      res.json(actualizada)
    } catch (err) {
      next(err)
    }
  }

  eliminarColumna = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.bibliotecaRepo.eliminarColumna(req.params.columnaId, req.userId)
      res.status(204).send()
    } catch (err) {
      next(err)
    }
  }

  getStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.params.usuarioId
      const resultado = await this.bibliotecaRepo.obtenerLista(targetUserId)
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

  agregar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { propietarioId, animeId, estado, episodiosVistos, esPrivada, notasPrivadas } = req.body
      let targetUserId = req.userId

      if (propietarioId && propietarioId !== req.userId) {
        await this.bibliotecaRepo.verificarColaborador(req.userId, propietarioId, estado)
        targetUserId = propietarioId
      }

      let animeIdEnDb = animeId
      if (animeIdEnDb && !animeIdEnDb.includes('-')) {
        const { anime } = await this.obtenerDetalleAnime.execute(String(animeIdEnDb))
        animeIdEnDb = anime.id
      }

      const entrada = await this.agregarALista.execute({
        usuarioId: targetUserId,
        animeId: animeIdEnDb,
        estado,
        episodiosVistos,
        esPrivada,
        notasPrivadas,
      })

      const animeDb = await this.animeDataService.findById(animeIdEnDb)
      if (animeDb?.externalId) this.animeCache.delete(`detalle_exec_${animeDb.externalId}`)

      import('../../application/services/EvaluadorLogrosService').then(({ evaluadorLogros }) => {
        evaluadorLogros.evaluarLogros(targetUserId, this.logrosUseCases)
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

      let animeIdEnDb = req.params.animeId
      if (animeIdEnDb && !animeIdEnDb.includes('-')) {
        const { anime } = await this.obtenerDetalleAnime.execute(String(animeIdEnDb))
        animeIdEnDb = anime.id
      }

      const entrada = await this.agregarALista.execute({
        usuarioId: targetUserId,
        animeId: animeIdEnDb,
        ...req.body,
      })

      import('../../application/services/EvaluadorLogrosService').then(({ evaluadorLogros }) => {
        evaluadorLogros.evaluarLogros(targetUserId)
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
        await this.bibliotecaRepo.verificarColaborador(req.userId, propietarioId)
        targetUserId = propietarioId
      }

      let animeIdEnDb = req.params.animeId
      if (animeIdEnDb && !animeIdEnDb.includes('-')) {
        const { anime } = await this.obtenerDetalleAnime.execute(String(animeIdEnDb))
        animeIdEnDb = anime.id
      }

      await this.eliminarDeLista.execute({ usuarioId: targetUserId, animeId: animeIdEnDb })

      const animeDb = await this.animeDataService.findById(animeIdEnDb)
      if (animeDb?.externalId) this.animeCache.delete(`detalle_exec_${animeDb.externalId}`)

      res.status(204).send()
    } catch (err) {
      next(err)
    }
  }

  toggleFavorito = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { animeId } = req.params
      const resultado = await this.bibliotecaRepo.toggleFavorito(animeId, req.userId)

      const animeDb = await this.animeDataService.findById(animeId)
      if (animeDb?.externalId) this.animeCache.delete(`detalle_exec_${animeDb.externalId}`)

      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }
}
