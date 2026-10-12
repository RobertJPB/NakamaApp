import { Request, Response, NextFunction } from 'express'
import { ObtenerRanking } from '../../application/usecases/ranking/ObtenerRanking'

export class RankingController {
  constructor(private obtenerRanking: ObtenerRanking) {}

  global = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const limit = req.query.limit ? Math.min(Number(req.query.limit), 100) : 100
      const results = await this.obtenerRanking.execute({ tipo: 'global', limit })
      res.json(results)
    } catch (err) {
      next(err)
    }
  }

  temporada = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const resultado = await this.obtenerRanking.execute({ tipo: 'temporada' })
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  masVistos = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 100
      const resultado = await this.obtenerRanking.execute({ tipo: 'mas-vistos', limit })
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  masGustados = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 100
      const resultado = await this.obtenerRanking.execute({ tipo: 'mas-gustados', limit })
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }
}
