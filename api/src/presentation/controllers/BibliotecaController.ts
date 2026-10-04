import { Request, Response, NextFunction } from 'express'
import { ICache } from "../../domain/cache/ICache";
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { ObtenerListaBiblioteca } from "../../application/usecases/biblioteca/BibliotecaUseCasesPrisma";
import { ObtenerColumnasBiblioteca } from "../../application/usecases/biblioteca/BibliotecaUseCasesPrisma";
import { GuardarColumnaBiblioteca } from "../../application/usecases/biblioteca/BibliotecaUseCasesPrisma";
import { QuitarColumnaGuardada } from "../../application/usecases/biblioteca/BibliotecaUseCasesPrisma";
import { GenerarInviteColumna } from "../../application/usecases/biblioteca/BibliotecaUseCasesPrisma";
import { AceptarInviteColumna } from "../../application/usecases/biblioteca/BibliotecaUseCasesPrisma";
import { CrearColumnaBiblioteca } from "../../application/usecases/biblioteca/BibliotecaUseCasesPrisma";
import { ActualizarColumnaBiblioteca } from "../../application/usecases/biblioteca/BibliotecaUseCasesPrisma";
import { EliminarColumnaBiblioteca } from "../../application/usecases/biblioteca/BibliotecaUseCasesPrisma";
import { VerificarColaborador } from "../../application/usecases/biblioteca/BibliotecaUseCasesPrisma";
import { ObtenerDetalleAnime } from "../../application/usecases/anime/ObtenerDetalleAnime";
import { AgregarALista } from "../../application/usecases/biblioteca/AgregarALista";
import { IAnimeRepository } from "../../domain/repositories/IAnimeRepository";
import { LogrosUseCases } from "../../application/usecases/logros/LogrosUseCases";
import { EliminarDeLista } from "../../application/usecases/biblioteca/EliminarDeLista";
import { ToggleFavoritoBiblioteca } from "../../application/usecases/biblioteca/BibliotecaUseCasesPrisma";

export class BibliotecaController {
  constructor(private obtenerListaBiblioteca: ObtenerListaBiblioteca, private obtenerColumnasBiblioteca: ObtenerColumnasBiblioteca, private guardarColumnaBiblioteca: GuardarColumnaBiblioteca, private quitarColumnaGuardadaUseCase: QuitarColumnaGuardada, private generarInviteColumna: GenerarInviteColumna, private aceptarInviteColumna: AceptarInviteColumna, private crearColumnaBiblioteca: CrearColumnaBiblioteca, private actualizarColumnaBiblioteca: ActualizarColumnaBiblioteca, private eliminarColumnaBiblioteca: EliminarColumnaBiblioteca, private verificarColaborador: VerificarColaborador, private obtenerDetalleAnime: ObtenerDetalleAnime, private agregarALista: AgregarALista, private animeDataService: IAnimeRepository, private animeCache: ICache<any>, private logrosUseCases: LogrosUseCases, private eliminarDeLista: EliminarDeLista, private toggleFavoritoBiblioteca: ToggleFavoritoBiblioteca) {}

  getLista = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.params.usuarioId
      const resultado = await this.obtenerListaBiblioteca.execute(targetUserId)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  getColumnas = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.params.usuarioId
      const resultado = await this.obtenerColumnasBiblioteca.execute(targetUserId)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  guardarColumna = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.params
      await this.guardarColumnaBiblioteca.execute(columnaId, req.userId)

      res.json({ message: 'Lista guardada correctamente' })
    } catch (err) {
      next(err)
    }
  }

  quitarColumnaGuardada = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.params
      await this.quitarColumnaGuardadaUseCase.execute(columnaId, req.userId)

      res.json({ message: 'Lista removida de guardados' })
    } catch (err) {
      next(err)
    }
  }

  generarInvite = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.params
      const inviteUrl = await this.generarInviteColumna.execute(columnaId, req.userId)

      res.json({ url: inviteUrl })
    } catch (err) {
      next(err)
    }
  }

  aceptarInvite = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.body
      await this.aceptarInviteColumna.execute(columnaId, req.userId)
      res.json({ mensaje: 'Invitación aceptada correctamente' })
    } catch (err) {
      next(err)
    }
  }

  crearColumna = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const nueva = await this.crearColumnaBiblioteca.execute(req.userId, req.body)
      res.status(201).json(nueva)
    } catch (err) {
      next(err)
    }
  }

  actualizarColumna = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const actualizada = await this.actualizarColumnaBiblioteca.execute(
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
      await this.eliminarColumnaBiblioteca.execute(req.params.columnaId, req.userId)
      res.status(204).send()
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

  agregar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { propietarioId, animeId, estado, episodiosVistos, esPrivada, notasPrivadas } = req.body
      let targetUserId = req.userId

      if (propietarioId && propietarioId !== req.userId) {
        await this.verificarColaborador.execute(req.userId, propietarioId, estado)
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
        estado: estado,
        episodiosVistos: episodiosVistos,
        esPrivada: esPrivada,
        notasPrivadas: notasPrivadas,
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
      const { propietarioId: _propietarioId } = req.body
      let targetUserId = req.userId
      // Note: For actualizar, we might need to check if the anime is in a collaborated list.
      // But usually 'actualizar' is for episodes/score, which is more complex in shared lists.
      // For now, allow it if it's their own or they specify propietarioId.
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
      const { propietarioId, estado: _estado } = req.body
      let targetUserId = req.userId

      // In eliminar, we might just be removing it entirely or removing it from a specific list.
      // Container's eliminarDeLista removes the entire anime from the user's lists.
      // Since a collaborated list is just an 'estado' in the owner's record, removing it entirely
      // might affect other lists of the owner. But wait, `eliminar` is called when they click the trash icon.
      if (propietarioId && propietarioId !== req.userId) {
        await this.verificarColaborador.execute(req.userId, propietarioId)
        targetUserId = propietarioId
      }

      let animeIdEnDb = req.params.animeId
      if (animeIdEnDb && !animeIdEnDb.includes('-')) {
        const { anime } = await this.obtenerDetalleAnime.execute(String(animeIdEnDb))
        animeIdEnDb = anime.id
      }

      await this.eliminarDeLista.execute({
        usuarioId: targetUserId,
        animeId: animeIdEnDb,
      })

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
      const resultado = await this.toggleFavoritoBiblioteca.execute(animeId, req.userId)

      const animeDb = await this.animeDataService.findById(animeId)
      if (animeDb?.externalId) this.animeCache.delete(`detalle_exec_${animeDb.externalId}`)

      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }
}
