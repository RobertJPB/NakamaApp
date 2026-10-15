// Infrastructure layer — repository singletons
// All repos are created once (singleton pattern) and exported for reuse in services.ts and index.ts

import { PrismaAnimeRepository } from '../repositories/PrismaAnimeRepository'
import { PrismaUsuarioRepository } from '../repositories/PrismaUsuarioRepository'
import { PrismaResenaRepository } from '../repositories/PrismaResenaRepository'
import { PrismaListaRepository } from '../repositories/PrismaListaRepository'
import { PrismaListaMangaRepository } from '../repositories/PrismaListaMangaRepository'
import { PrismaComunidadRepository } from '../repositories/PrismaComunidadRepository'
import { PrismaColeccionRepository } from '../repositories/PrismaColeccionRepository'
import { PrismaFeedRepository } from '../repositories/PrismaFeedRepository'
import { PrismaNotificacionRepository } from '../repositories/PrismaNotificacionRepository'
import { PrismaBibliotecaRepository } from '../repositories/PrismaBibliotecaRepository'
import { PrismaNoticiaRepository } from '../repositories/PrismaNoticiaRepository'
import { PrismaPlantillaRepository } from '../repositories/PrismaPlantillaRepository'
import { PrismaResenaPersonajeRepository } from '../repositories/PrismaResenaPersonajeRepository'
import { PrismaEstadisticasRepository } from '../repositories/PrismaEstadisticasRepository'
import { PrismaLogroRepository } from '../repositories/PrismaLogroRepository'
import { PrismaRecordatorioRepository } from '../repositories/PrismaRecordatorioRepository'
import { ReporteRepository } from '../repositories/ReporteRepository'
import { PrismaMerchandisingRepository } from '../repositories/PrismaMerchandisingRepository'
import { PrismaSuscripcionRepository } from '../repositories/PrismaSuscripcionRepository'
import { PrismaWebhookEventRepository } from '../repositories/PrismaWebhookEventRepository'
import { JsonRankingRepository } from '../repositories/JsonRankingRepository'
import { prisma } from '../database/prisma/client'

import { PrismaOutboxRepository } from '../repositories/PrismaOutboxRepository'
import { OutboxEventBus } from '../events/OutboxEventBus'
import { NotificationEventHandler } from '../events/handlers/NotificationEventHandler'
import {
  ResenaLikeadaEvent,
  PublicacionLikeadaEvent,
  ComentarioCreadoEvent,
  UsuarioSeguidoEvent,
} from '../../domain/events/DomainEvents'

export const outboxRepo = new PrismaOutboxRepository()
export const eventBus = new OutboxEventBus(outboxRepo)
export const notificacionRepo = new PrismaNotificacionRepository()
export const notificationEventHandler = new NotificationEventHandler(notificacionRepo)

eventBus.subscribe<ResenaLikeadaEvent>('resena.likeada', (e) =>
  notificationEventHandler.handleResenaLikeada(e)
)
eventBus.subscribe<PublicacionLikeadaEvent>('publicacion.likeada', (e) =>
  notificationEventHandler.handlePublicacionLikeada(e)
)
eventBus.subscribe<ComentarioCreadoEvent>('comentario.creado', (e) =>
  notificationEventHandler.handleComentarioCreado(e)
)
eventBus.subscribe<UsuarioSeguidoEvent>('usuario.seguido', (e) =>
  notificationEventHandler.handleUsuarioSeguido(e)
)

export const animeRepo = new PrismaAnimeRepository()
export const usuarioRepo = new PrismaUsuarioRepository()
export const resenaRepo = new PrismaResenaRepository()
export const listaRepo = new PrismaListaRepository()
export const listaMangaRepo = new PrismaListaMangaRepository()
export const comunidadRepo = new PrismaComunidadRepository()
export const coleccionRepo = new PrismaColeccionRepository()
export const feedRepo = new PrismaFeedRepository()
export const bibliotecaRepo = new PrismaBibliotecaRepository()
export const noticiaRepo = new PrismaNoticiaRepository()
export const plantillaRepo = new PrismaPlantillaRepository()
export const resenaPersonajeRepo = new PrismaResenaPersonajeRepository()
export const estadisticasRepo = new PrismaEstadisticasRepository(prisma)
export const logroRepo = new PrismaLogroRepository(prisma)
export const recordatorioRepo = new PrismaRecordatorioRepository(prisma)
export const reporteRepo = new ReporteRepository(prisma)
export const merchandisingRepo = new PrismaMerchandisingRepository(prisma)
export const suscripcionRepo = new PrismaSuscripcionRepository()
export const webhookRepo = new PrismaWebhookEventRepository()
export const rankingRepo = new JsonRankingRepository()
