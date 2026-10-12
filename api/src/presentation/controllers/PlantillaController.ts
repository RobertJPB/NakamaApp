import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import {
  ListarPlantillas,
  CrearPlantilla,
  EliminarPlantilla,
} from '../../application/usecases/plantilla/PlantillaUseCases'

export class PlantillaController {
  constructor(
    private readonly listarPlantillas: ListarPlantillas,
    private readonly crearPlantillaUseCase: CrearPlantilla,
    private readonly eliminarPlantillaUseCase: EliminarPlantilla
  ) {}

  listar = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const plantillas = await this.listarPlantillas.execute()
      res.json(plantillas)
    } catch (err) {
      next(err)
    }
  }

  crear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { nombre, datos } = req.body
      const usuarioId = req.userId

      if (!usuarioId) {
        throw new DomainError('No autorizado', 401)
      }

      const plantilla = await this.crearPlantillaUseCase.execute({ nombre, datos, usuarioId })
      res.status(201).json(plantilla)
    } catch (err) {
      next(err)
    }
  }

  eliminar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const usuarioId = req.userId

      if (!usuarioId) {
        throw new DomainError('No autorizado', 401)
      }

      await this.eliminarPlantillaUseCase.execute(id, usuarioId)
      res.status(204).send()
    } catch (err) {
      next(err)
    }
  }
}
