import { logger } from '../../utils/logger'
import { Request, Response } from 'express'
import { LogrosUseCases } from '../../application/usecases/logros/LogrosUseCases'
import { EvaluadorLogrosService } from '../../application/services/EvaluadorLogrosService'

export class LogroController {
  constructor(
    private logrosUseCases: LogrosUseCases,
    private evaluadorLogros?: EvaluadorLogrosService
  ) {}

  obtenerLogrosUsuario = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params // ID del usuario
      // Se evalúan aquí también para que la actividad previa (o la que no dispara eventos,
      // como seguidores o comunidades) desbloquee sus logros al ver el perfil
      await this.evaluadorLogros?.evaluarLogros(id)
      const logros = await this.logrosUseCases.obtenerLogrosUsuario(id)
      res.json(logros)
    } catch (error: unknown) {
      logger.error({ err: error }, '[LogroController] Error al obtener logros:')
      res.status(500).json({ error: 'Error al obtener logros del usuario' })
    }
  }

  obtenerTodosLosLogros = async (req: Request, res: Response): Promise<void> => {
    try {
      const logros = await this.logrosUseCases.obtenerTodosLosLogros()
      res.json(logros)
    } catch (error: unknown) {
      logger.error({ err: error }, '[LogroController] Error al obtener todos los logros:')
      res.status(500).json({ error: 'Error interno del servidor' })
    }
  }
}
