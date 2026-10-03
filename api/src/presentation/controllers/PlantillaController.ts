import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { IPlantillaRepository } from '../../domain/repositories/IPlantillaRepository'

export class PlantillaController {
  constructor(private readonly plantillaRepo: IPlantillaRepository) {}

  listar = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const plantillas = await this.plantillaRepo.listar()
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
        return res.status(401).json({ error: 'No autorizado' })
      }

      if (!nombre || !datos) {
        return res.status(400).json({ error: 'Nombre y datos son requeridos' })
      }

      const plantilla = await this.plantillaRepo.crear({ nombre, datos, usuarioId })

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
        return res.status(401).json({ error: 'No autorizado' })
      }

      await this.plantillaRepo.eliminar(id, usuarioId)

      res.status(204).send()
    } catch (err) {
      next(err)
    }
  }
}

