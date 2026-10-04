import { Request, Response } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { container } from '../../infrastructure/container'

export class BibliotecaMangaController {
  getLista = async (req: Request, res: Response) => {
    try {
      const { usuarioId } = req.params
      const lista = await container.listaMangaDataService.findByUsuario(usuarioId)
      res.json({ lista })
    } catch (e: unknown) {
      const error = e as Error
      res.status(500).json({ error: error.message })
    }
  }

  getStats = async (req: Request, res: Response) => {
    try {
      const { usuarioId } = req.params
      const stats = await container.listaMangaDataService.getStats(usuarioId)
      res.json({ stats })
    } catch (e: unknown) {
      const error = e as Error
      res.status(500).json({ error: error.message })
    }
  }

  agregar = async (req: AuthRequest, res: Response) => {
    try {
      const { mangaId, estado } = req.body
      const usuarioId = req.userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })
      const upserted = await container.listaMangaDataService.upsert({
        usuarioId,
        mangaId,
        estados: [estado],
      })
      res.json(upserted)
    } catch (e: unknown) {
      const error = e as Error
      res.status(500).json({ error: error.message })
    }
  }

  actualizar = async (req: AuthRequest, res: Response) => {
    try {
      const { mangaId } = req.params
      const usuarioId = req.userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      const entrada = await container.listaMangaDataService.findEntrada(usuarioId, mangaId)
      if (!entrada) return res.status(404).json({ error: 'No encontrado' })

      const upserted = await container.listaMangaDataService.upsert({
        usuarioId,
        mangaId,
        estados: req.body.estados ?? entrada.estados,
        capitulosLeidos: req.body.capitulosLeidos ?? entrada.capitulosLeidos,
        esPrivada: req.body.esPrivada ?? entrada.esPrivada,
        notasPrivadas: req.body.notasPrivadas ?? entrada.notasPrivadas,
      })
      res.json(upserted)
    } catch (e: unknown) {
      const error = e as Error
      res.status(500).json({ error: error.message })
    }
  }

  eliminar = async (req: AuthRequest, res: Response) => {
    try {
      const { mangaId } = req.params
      const usuarioId = req.userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      await container.listaMangaDataService.delete(usuarioId, mangaId)
      res.json({ success: true })
    } catch (e: unknown) {
      const error = e as Error
      res.status(500).json({ error: error.message })
    }
  }

  toggleFavorito = async (req: AuthRequest, res: Response) => {
    try {
      const { mangaId } = req.params
      const usuarioId = req.userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      const entrada = await container.listaMangaDataService.findEntrada(usuarioId, mangaId)
      const esFavorito = entrada ? !entrada.esFavorito : true

      await container.listaMangaDataService.upsert({ usuarioId, mangaId, esFavorito })
      res.json({ success: true, esFavorito })
    } catch (e: unknown) {
      const error = e as Error
      res.status(500).json({ error: error.message })
    }
  }
}

