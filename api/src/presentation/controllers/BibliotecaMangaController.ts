import { Request, Response } from 'express'
import { container } from '../../infrastructure/container'

export class BibliotecaMangaController {
  getLista = async (req: Request, res: Response) => {
    try {
      const { usuarioId } = req.params
      const lista = await container.listaMangaRepo.findByUsuario(usuarioId)
      res.json({ lista })
    } catch (e: any) {
      res.status(500).json({ error: e.message })
    }
  }

  getStats = async (req: Request, res: Response) => {
    try {
      const { usuarioId } = req.params
      const stats = await container.listaMangaRepo.getStats(usuarioId)
      res.json({ stats })
    } catch (e: any) {
      res.status(500).json({ error: e.message })
    }
  }

  agregar = async (req: Request, res: Response) => {
    try {
      const { mangaId, estado } = req.body
      const usuarioId = (req as any).userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })
      const upserted = await container.listaMangaRepo.upsert({
        usuarioId,
        mangaId,
        estados: [estado],
      })
      res.json(upserted)
    } catch (e: any) {
      res.status(500).json({ error: e.message })
    }
  }

  actualizar = async (req: Request, res: Response) => {
    try {
      const { mangaId } = req.params
      const usuarioId = (req as any).userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      const entrada = await container.listaMangaRepo.findEntrada(usuarioId, mangaId)
      if (!entrada) return res.status(404).json({ error: 'No encontrado' })

      const upserted = await container.listaMangaRepo.upsert({
        usuarioId,
        mangaId,
        estados: req.body.estados ?? entrada.estados,
        capitulosLeidos: req.body.capitulosLeidos ?? entrada.capitulosLeidos,
        esPrivada: req.body.esPrivada ?? entrada.esPrivada,
        notasPrivadas: req.body.notasPrivadas ?? entrada.notasPrivadas,
      })
      res.json(upserted)
    } catch (e: any) {
      res.status(500).json({ error: e.message })
    }
  }

  eliminar = async (req: Request, res: Response) => {
    try {
      const { mangaId } = req.params
      const usuarioId = (req as any).userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      await container.listaMangaRepo.delete(usuarioId, mangaId)
      res.json({ success: true })
    } catch (e: any) {
      res.status(500).json({ error: e.message })
    }
  }

  toggleFavorito = async (req: Request, res: Response) => {
    try {
      const { mangaId } = req.params
      const usuarioId = (req as any).userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      const entrada = await container.listaMangaRepo.findEntrada(usuarioId, mangaId)
      const esFavorito = entrada ? !entrada.esFavorito : true

      await container.listaMangaRepo.upsert({ usuarioId, mangaId, esFavorito })
      res.json({ success: true, esFavorito })
    } catch (e: any) {
      res.status(500).json({ error: e.message })
    }
  }
}
