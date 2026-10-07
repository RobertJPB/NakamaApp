import { Prisma } from '@prisma/client'

type ResenaFeedQuery = Prisma.ResenaGetPayload<{
  include: {
    usuario: {
      select: {
        username: true
        nombreDisplay: true
        avatarUrl: true
        marcoUrl: true
        logroDestacado: true
      }
    }
    anime: { select: { titulo: true; externalId: true; imagenUrl: true } }
    reacciones: { take: 0 }
    comentarios: {
      include: {
        usuario: {
          select: {
            id: true
            nombreDisplay: true
            username: true
            avatarUrl: true
            logroDestacado: true
          }
        }
      }
    }
  }
}>
