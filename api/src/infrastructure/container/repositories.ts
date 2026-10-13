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

import { EventEmitterEventBus } from '../events/EventEmitterEventBus'
import { NotificationEventHandler } from '../events/handlers/NotificationEventHandler'

export const eventBus = new EventEmitterEventBus()

eventBus.subscribe('resena.likeada', NotificationEventHandler.handleResenaLikeada)
eventBus.subscribe('publicacion.likeada', NotificationEventHandler.handlePublicacionLikeada)
eventBus.subscribe('comentario.creado', NotificationEventHandler.handleComentarioCreado)
eventBus.subscribe('usuario.seguido', NotificationEventHandler.handleUsuarioSeguido)

export const animeRepo = new PrismaAnimeRepository()
export const usuarioRepo = new PrismaUsuarioRepository(eventBus)
export const resenaRepo = new PrismaResenaRepository(eventBus)
export const listaRepo = new PrismaListaRepository()
export const listaMangaRepo = new PrismaListaMangaRepository()
export const comunidadRepo = new PrismaComunidadRepository()
export const coleccionRepo = new PrismaColeccionRepository()
export const feedRepo = new PrismaFeedRepository(eventBus)
export const notificacionRepo = new PrismaNotificacionRepository()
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
