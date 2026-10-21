import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { parsePagination } from '../middlewares/pagination'
import { ComprobarBloqueo } from '../../application/usecases/usuario/Bloqueos'
import { ActualizarPerfil } from '../../application/usecases/usuario/ActualizarPerfil'
import { EliminarCuenta } from '../../application/usecases/usuario/EliminarCuenta'
import {
  ObtenerUsuarioActual,
  ObtenerPerfilUsuario,
  ObtenerActividadUsuario,
  RegistrarDispositivoUsuario,
} from '../../application/usecases/usuario/UsuarioQueryUseCases'

import { CURRENT_TERMS_VERSION } from '../../config/legal'
import { prisma } from '../../infrastructure/database/prisma/client'

export class UsuarioController {
  constructor(
    private obtenerUsuarioActual: ObtenerUsuarioActual,
    private obtenerPerfilUsuario: ObtenerPerfilUsuario,
    private comprobarBloqueo: ComprobarBloqueo,
    private actualizarPerfil: ActualizarPerfil,
    private eliminarCuentaUseCase: EliminarCuenta,
    private obtenerActividadUsuario: ObtenerActividadUsuario,
    private registrarDispositivoUsuario: RegistrarDispositivoUsuario
  ) {}

  me = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const usuario = await this.obtenerUsuarioActual.execute(req.userId)
      const rawUser = usuario as unknown as Record<string, unknown>
      const necesitaReaceptarTerminos =
        !rawUser.terminosVersion ||
        rawUser.terminosVersion !== CURRENT_TERMS_VERSION ||
        rawUser.edadConfirmada !== true

      res.json({
        ...usuario,
        necesitaReaceptarTerminos,
      })
    } catch (err) {
      next(err)
    }
  }

  aceptarTerminos = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { edadConfirmada } = req.body as { terminosVersion: string; edadConfirmada: boolean }
      if (edadConfirmada !== true) {
        throw new DomainError('Debes confirmar que cumples con la edad mínima requerida', 400)
      }

      const actualizado = await prisma.usuario.update({
        where: { id: req.userId },
        data: {
          terminosVersion: CURRENT_TERMS_VERSION,
          terminosAceptadosEn: new Date(),
          edadConfirmada: true,
        },
      })

      res.json({
        message: 'Términos y condiciones aceptados correctamente',
        terminosVersion: actualizado.terminosVersion,
        terminosAceptadosEn: actualizado.terminosAceptadosEn,
        edadConfirmada: actualizado.edadConfirmada,
        necesitaReaceptarTerminos: false,
      })
    } catch (err) {
      next(err)
    }
  }

  perfil = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const usuario = await this.obtenerPerfilUsuario.execute(req.params.username)

      // Un perfil bloqueado (en cualquier dirección) se comporta como inexistente
      if (req.userId && (await this.comprobarBloqueo.execute(req.userId, usuario.id))) {
        throw new DomainError('Usuario no encontrado', 404)
      }

      let esSeguido = false
      if (req.userId) {
        const estado = await this.obtenerPerfilUsuario.obtenerEstadoSeguimiento(
          req.userId,
          usuario.id
        )
        esSeguido = estado === 'aceptado'
      }

      res.json({
        ...usuario,
        totalAnimesLista: usuario._count?.lista ?? 0,
        totalResenas: usuario._count?.resenas ?? 0,
        totalSeguidores: usuario._count?.seguidores ?? 0,
        totalSiguiendo: usuario._count?.siguiendo ?? 0,
        esSeguido,
      })
    } catch (err) {
      next(err)
    }
  }

  actualizar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const usuario = await this.actualizarPerfil.execute({
        usuarioId: req.userId,
        ...req.body,
      })
      res.json(usuario)
    } catch (err) {
      next(err)
    }
  }

  eliminarCuenta = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.eliminarCuentaUseCase.execute(req.userId)
      res.json({ message: 'Cuenta eliminada exitosamente' })
    } catch (err) {
      next(err)
    }
  }

  actividad = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const username = req.params.username
      const { limit } = parsePagination(req.query, 20, 50)
      const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : null

      const feed = await this.obtenerActividadUsuario.execute(username, req.userId, cursor, limit)
      res.json(feed)
    } catch (err) {
      next(err)
    }
  }

  registrarDispositivo = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId
      if (!userId) throw new DomainError('No autorizado', 401)

      const { fcmToken, plataforma, modelo } = req.body
      const result = await this.registrarDispositivoUsuario.execute(
        userId,
        fcmToken,
        plataforma,
        modelo
      )

      res.json({ success: true, dispositivo: result })
    } catch (err) {
      next(err)
    }
  }
}
