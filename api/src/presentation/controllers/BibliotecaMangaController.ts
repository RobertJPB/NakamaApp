import { Request, Response } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { IListaMangaRepository } from '../../domain/repositories/IListaMangaRepository'

export class BibliotecaMangaController {
  constructor(private listaMangaDataService: IListaMangaRepository) {}

  getLista = async (req: Request, res: Response) => {
    try {
      const { usuarioId } = req.params
      const lista = await this.listaMangaDataService.findByUsuario(usuarioId)
      res.json({ lista })
    } catch (e: unknown) {
      const error = e as Error
      res.status(500).json({ error: (error instanceof Error ? error.message : String(error)) })
    }
  }

  getStats = async (req: Request, res: Response) => {
    try {
      const { usuarioId } = req.params
      const stats = await this.listaMangaDataService.getStats(usuarioId)
      res.json({ stats })
    } catch (e: unknown) {
      const error = e as Error
      res.status(500).json({ error: (error instanceof Error ? error.message : String(error)) })
    }
  }

  agregar = async (req: AuthRequest, res: Response) => {
    try {
      const { mangaId, estado } = req.body
      const usuarioId = req.userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })
      const upserted = await this.listaMangaDataService.upsert({
        usuarioId,
        mangaId,
        estados: [estado],
      })
      res.json(upserted)
    } catch (e: unknown) {
      const error = e as Error
      res.status(500).json({ error: (error instanceof Error ? error.message : String(error)) })
    }
  }

  actualizar = async (req: AuthRequest, res: Response) => {
    try {
      const { mangaId } = req.params
      const usuarioId = req.userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      const entrada = await this.listaMangaDataService.findEntrada(usuarioId, mangaId)
      if (!entrada) return res.status(404).json({ error: 'No encontrado' })

      const upserted = await this.listaMangaDataService.upsert({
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
      res.status(500).json({ error: (error instanceof Error ? error.message : String(error)) })
    }
  }

  eliminar = async (req: AuthRequest, res: Response) => {
    try {
      const { mangaId } = req.params
      const usuarioId = req.userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      await this.listaMangaDataService.delete(usuarioId, mangaId)
      res.json({ success: true })
    } catch (e: unknown) {
      const error = e as Error
      res.status(500).json({ error: (error instanceof Error ? error.message : String(error)) })
    }
  }

  toggleFavorito = async (req: AuthRequest, res: Response) => {
    try {
      const { mangaId } = req.params
      const usuarioId = req.userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      const entrada = await this.listaMangaDataService.findEntrada(usuarioId, mangaId)
      const esFavorito = entrada ? !entrada.esFavorito : true

      await this.listaMangaDataService.upsert({ usuarioId, mangaId, esFavorito })
      res.json({ success: true, esFavorito })
    } catch (e: unknown) {
      const error = e as Error
      res.status(500).json({ error: (error instanceof Error ? error.message : String(error)) })
    }
  }
}
