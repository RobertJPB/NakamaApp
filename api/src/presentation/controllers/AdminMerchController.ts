import { logger } from '../../utils/logger'
import { Request, Response } from 'express'
import { container } from '../../infrastructure/container'

export class AdminMerchController {
  // Listar items, opcionalmente filtrados por anime
  list = async (req: Request, res: Response): Promise<void> => {
    try {
      const animeTitulo = req.query.anime as string

      const items = await container.merchandisingDataService.buscar('', '', animeTitulo || '', 0, 1000)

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

      const newItem = await container.merchandisingDataService.create({
        animeTitulo: animeTitulo.toLowerCase(), // Normalizamos para que coincida en búsquedas
        titulo,
        precio,
        imagenUrl,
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

      const updatedItem = await container.merchandisingDataService.update(id, {
        animeTitulo: animeTitulo ? animeTitulo.toLowerCase() : undefined,
        titulo,
        precio,
        imagenUrl,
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

      await container.merchandisingDataService.delete(id)

      res.status(204).send()
    } catch (error) {
      logger.error({ err: error }, '[AdminMerchController] Delete error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }
}
