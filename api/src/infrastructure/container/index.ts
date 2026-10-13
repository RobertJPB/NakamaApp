// Application layer — use-case wiring
// Modular DI composition root.
// Each domain is encapsulated in its own module under container/modules/
// and assembled here for application-wide injection.

import { prisma } from '../database/prisma/client'
import { animeModule } from './modules/anime'
import { usuariosModule } from './modules/usuarios'
import { bibliotecaModule } from './modules/biblioteca'
import { comunidadModule } from './modules/comunidad'
import { contenidoModule } from './modules/contenido'
import { pagosModule } from './modules/pagos'
import { logrosModule } from './modules/logros'
import { emailService } from './services'
import { eventBus } from './repositories'

export {
  animeModule,
  usuariosModule,
  bibliotecaModule,
  comunidadModule,
  contenidoModule,
  pagosModule,
  logrosModule,
  eventBus,
}

export const container = {
  checkHealth: async () => {
    await prisma.$queryRaw`SELECT 1`
  },

  // ── Bus de eventos de dominio ────────────────────────────────────────────────
  eventBus,

  // ── Servicios ──────────────────────────────────────────────────────────────
  emailService,

  // ── Módulo Anime ───────────────────────────────────────────────────────────
  ...animeModule,

  // ── Módulo Usuarios ────────────────────────────────────────────────────────
  ...usuariosModule,

  // ── Módulo Biblioteca ──────────────────────────────────────────────────────
  ...bibliotecaModule,

  // ── Módulo Comunidad, Feed, Reseñas, Notificaciones, Reportes ──────────────
  ...comunidadModule,

  // ── Módulo Contenido (Noticias, Plantillas, Recordatorios, Merch, Colecciones)
  ...contenidoModule,

  // ── Módulo Pagos ───────────────────────────────────────────────────────────
  ...pagosModule,

  // ── Módulo Logros ──────────────────────────────────────────────────────────
  ...logrosModule,
}

export type Container = typeof container
