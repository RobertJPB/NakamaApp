import { logger } from '../../utils/logger'
import { Request, Response } from 'express'
import { IMerchandisingRepository } from "../../domain/repositories/IMerchandisingRepository";

export class AdminMerchController {
  constructor(private merchandisingDataService: IMerchandisingRepository) {}

  // Listar items, opcionalmente filtrados por anime
  list = async (req: Request, res: Response): Promise<void> => {
    try {
      const animeTitulo = req.query.anime as string

      const items = await this.merchandisingDataService.buscar('', '', animeTitulo || '', 0, 1000)

      res.json({ data: items })
    } catch (error) {
      logger.error({ err: error }, '[AdminMerchController] List error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  // Crear un nuevo item
  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const { animeTitulo, titulo, precio, imagenUrl, url, tienda, categoria } = req.body

      if (!animeTitulo || !titulo || !url) {
        res.status(400).json({ error: 'Faltan campos requeridos (animeTitulo, titulo, url)' })
        return
      }

      const newItem = await this.merchandisingDataService.create({
        animeTitulo: animeTitulo.toLowerCase(), // Normalizamos para que coincida en búsquedas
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

  // Actualizar un item existente
  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const { animeTitulo, titulo, precio, imagenUrl, url, tienda, categoria } = req.body

      const updatedItem = await this.merchandisingDataService.update(id, {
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

  // Eliminar un item
  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params

      await this.merchandisingDataService.delete(id)

      res.status(204).send()
    } catch (error) {
      logger.error({ err: error }, '[AdminMerchController] Delete error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }
}
