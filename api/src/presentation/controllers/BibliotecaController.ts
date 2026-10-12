import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { ObtenerDetalleAnime } from '../../application/usecases/anime/ObtenerDetalleAnime'
import { AgregarALista } from '../../application/usecases/biblioteca/AgregarALista'
import { EliminarDeLista } from '../../application/usecases/biblioteca/EliminarDeLista'
import {
  ObtenerListaBiblioteca,
  ObtenerColumnasBiblioteca,
  GuardarColumnaBiblioteca,
  QuitarColumnaGuardada,
  GenerarInviteColumna,
  AceptarInviteColumna,
  CrearColumnaBiblioteca,
  ActualizarColumnaBiblioteca,
  EliminarColumnaBiblioteca,
  VerificarColaborador,
  ToggleFavoritoBiblioteca,
} from '../../application/usecases/biblioteca/BibliotecaUseCases'

export class BibliotecaController {
  constructor(
    private obtenerListaBiblioteca: ObtenerListaBiblioteca,
    private obtenerColumnasBiblioteca: ObtenerColumnasBiblioteca,
    private guardarColumnaBiblioteca: GuardarColumnaBiblioteca,
    private quitarColumnaGuardadaUseCase: QuitarColumnaGuardada,
    private generarInviteColumna: GenerarInviteColumna,
    private aceptarInviteColumna: AceptarInviteColumna,
    private crearColumnaBiblioteca: CrearColumnaBiblioteca,
    private actualizarColumnaBiblioteca: ActualizarColumnaBiblioteca,
    private eliminarColumnaBiblioteca: EliminarColumnaBiblioteca,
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

  getColumnas = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.params.usuarioId
      const resultado = await this.obtenerColumnasBiblioteca.execute(targetUserId)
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
      const { columnaId } = req.params
      const actualizada = await this.actualizarColumnaBiblioteca.execute(
        columnaId,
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
      const { columnaId } = req.params
      await this.eliminarColumnaBiblioteca.execute(columnaId, req.userId)
      res.json({ message: 'Lista eliminada correctamente' })
    } catch (err) {
      next(err)
    }
  }

  toggleFavorito = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { animeId } = req.params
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

      let animeIdEnDb = req.body.animeId
      if (this.obtenerDetalleAnime && animeIdEnDb && !animeIdEnDb.includes('-')) {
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
      if (this.obtenerDetalleAnime && animeIdEnDb && !animeIdEnDb.includes('-')) {
        const { anime } = await this.obtenerDetalleAnime.execute(String(animeIdEnDb))
        animeIdEnDb = anime.id
      }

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

      let animeIdEnDb = req.params.animeId
      if (this.obtenerDetalleAnime && animeIdEnDb && !animeIdEnDb.includes('-')) {
        const { anime } = await this.obtenerDetalleAnime.execute(String(animeIdEnDb))
        animeIdEnDb = anime.id
      }

      await this.eliminarDeLista.execute({ usuarioId: targetUserId, animeId: animeIdEnDb })
      res.json({ mensaje: 'Anime eliminado de la biblioteca' })
    } catch (err) {
      next(err)
    }
  }
}
