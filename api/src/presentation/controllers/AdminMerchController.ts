import { Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export class AdminMerchController {
  // Listar items, opcionalmente filtrados por anime
  list = async (req: Request, res: Response): Promise<void> => {
    try {
      const animeTitulo = req.query.anime as string

      const items = await prisma.merchandisingItem.findMany({
        where: animeTitulo
          ? {
              animeTitulo: {
                contains: animeTitulo,
                mode: 'insensitive',
              },
            }
          : undefined,
        orderBy: { creadoEn: 'desc' },
      })

      res.json({ data: items })
    } catch (error) {
      console.error('[AdminMerchController] List error:', error)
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

      const newItem = await prisma.merchandisingItem.create({
        data: {
          animeTitulo: animeTitulo.toLowerCase(), // Normalizamos para que coincida en búsquedas
          titulo,
          precio,
          imagenUrl,
          url,
          tienda,
          categoria,
        },
      })

      res.status(201).json({ data: newItem })
    } catch (error) {
      console.error('[AdminMerchController] Create error:', error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  // Actualizar un item existente
  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const { animeTitulo, titulo, precio, imagenUrl, url, tienda, categoria } = req.body

      const updatedItem = await prisma.merchandisingItem.update({
        where: { id },
        data: {
          animeTitulo: animeTitulo ? animeTitulo.toLowerCase() : undefined,
          titulo,
          precio,
          imagenUrl,
          url,
          tienda,
          categoria,
        },
      })

      res.json({ data: updatedItem })
    } catch (error) {
      console.error('[AdminMerchController] Update error:', error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  // Eliminar un item
  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params

      await prisma.merchandisingItem.delete({
        where: { id },
      })

      res.status(204).send()
    } catch (error) {
      console.error('[AdminMerchController] Delete error:', error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }
}
