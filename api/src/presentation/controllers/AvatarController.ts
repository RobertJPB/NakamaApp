import { Request, Response, NextFunction } from 'express'
import { prisma } from '../../infrastructure/database/prisma/client'

const DATA_URI = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i

/**
 * Sirve el avatar de un usuario como imagen. Los avatares subidos se guardan como data URI y
 * son demasiado grandes para incluirlos en listados (reseñas, feed): ahí se referencia esta ruta.
 */
export async function obtenerAvatar(req: Request, res: Response, next: NextFunction) {
  try {
    const usuario = await prisma.usuario.findFirst({
      where: { username: req.params.username },
      select: { avatarUrl: true },
    })
    const avatar = usuario?.avatarUrl
    if (!avatar) return res.status(404).end()

    const match = DATA_URI.exec(avatar)
    if (!match) {
      if (/^https?:\/\//i.test(avatar)) return res.redirect(302, avatar)
      return res.status(404).end()
    }

    res.setHeader('Content-Type', match[1])
    // La URL lleva un parámetro de versión que cambia con el avatar, así que se puede cachear
    res.setHeader('Cache-Control', 'public, max-age=86400')
    res.send(Buffer.from(match[2], 'base64'))
  } catch (err) {
    next(err)
  }
}
