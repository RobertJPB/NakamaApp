import { logger } from '../../utils/logger'
import { Request, Response } from 'express'
import {
  AdminListarMerch,
  AdminCrearMerch,
  AdminActualizarMerch,
  AdminEliminarMerch,
} from '../../application/usecases/merchandising/MerchandisingUseCases'

export class AdminMerchController {
  constructor(
    private readonly adminListarMerch: AdminListarMerch,
    private readonly adminCrearMerch: AdminCrearMerch,
    private readonly adminActualizarMerch: AdminActualizarMerch,
    private readonly adminEliminarMerch: AdminEliminarMerch
  ) {}

  list = async (req: Request, res: Response): Promise<void> => {
    try {
      const animeTitulo = req.query.anime as string
      const items = await this.adminListarMerch.execute(animeTitulo)
      res.json({ data: items })
    } catch (error) {
      logger.error({ err: error }, '[AdminMerchController] List error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const { animeTitulo, titulo, url, tienda, categoria } = req.body

      if (!animeTitulo || !titulo || !url) {
        res.status(400).json({ error: 'Faltan campos requeridos (animeTitulo, titulo, url)' })
        return
      }

      const newItem = await this.adminCrearMerch.execute({
        animeTitulo: animeTitulo.toLowerCase(),
        titulo,
        precio: req.body.precio !== undefined ? String(req.body.precio) : undefined,
        imagenUrl: req.body.imagenUrl || req.body.imagen,
        url,
        tienda,
        categoria,
      })

      res.status(201).json({ data: newItem })
    } catch (error) {
      logger.error({ err: error }, '[AdminMerchController] Create error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const { animeTitulo, titulo, url, tienda, categoria } = req.body

      const updatedItem = await this.adminActualizarMerch.execute(id, {
        animeTitulo: animeTitulo ? animeTitulo.toLowerCase() : undefined,
        titulo,
        precio: req.body.precio !== undefined ? String(req.body.precio) : undefined,
        imagenUrl: req.body.imagenUrl || req.body.imagen,
        url,
        tienda,
        categoria,
      })

      res.json({ data: updatedItem })
    } catch (error) {
      logger.error({ err: error }, '[AdminMerchController] Update error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      await this.adminEliminarMerch.execute(id)
      res.status(204).send()
    } catch (error) {
      logger.error({ err: error }, '[AdminMerchController] Delete error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }
}
