import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'

export class BibliotecaController {
  constructor(private obtenerListaBiblioteca: any, private obtenerColumnasBiblioteca: any, private guardarColumnaBiblioteca: any, private quitarColumnaGuardadaUseCase: any, private generarInviteColumna: any, private aceptarInviteColumna: any, private crearColumnaBiblioteca: any, private actualizarColumnaBiblioteca: any, private eliminarColumnaBiblioteca: any, private verificarColaborador: any, private obtenerDetalleAnime: any, private agregarALista: any, private animeDataService: any, private animeCache: any, private logrosUseCases: any, private eliminarDeLista: any, private toggleFavoritoBiblioteca: any) {}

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
