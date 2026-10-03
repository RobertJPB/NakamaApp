import { prisma } from '../../infrastructure/database/prisma/client'
import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { env } from '../../config/env'
import { logger } from '../../utils/logger'
import cron from 'node-cron'

export class LimpiarUsuariosHuerfanosJob {
  private static supabaseAdmin: SupabaseClient | null = null

  private static getAdminClient(): SupabaseClient | null {
    if (!this.supabaseAdmin && env.SUPABASE_SERVICE_ROLE_KEY) {
      this.supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    }
    return this.supabaseAdmin
  }

  static async runCleanup(): Promise<number> {
    const admin = this.getAdminClient()
    if (!admin) {
      logger.warn('[LimpiarUsuariosHuerfanosJob] SUPABASE_SERVICE_ROLE_KEY no está configurado, omitiendo limpieza.')
      return 0
    }

    try {
      // Ignorar usuarios recién creados (< 15 minutos) para evitar carreras durante el registro
      const quinceMinutosAtras = new Date(Date.now() - 15 * 60 * 1000)
      const usuariosBD = await prisma.usuario.findMany({
        where: { creadoEn: { lt: quinceMinutosAtras } },
        select: { id: true, email: true },
      })

      let eliminados = 0
      for (const u of usuariosBD) {
        try {
          const { data, error } = await admin.auth.admin.getUserById(u.id)
          if (error || !data.user) {
            logger.info({ usuarioId: u.id, email: u.email }, '[LimpiarUsuariosHuerfanosJob] Usuario huérfano detectado (no existe en Auth). Eliminando de BD...')
            await prisma.usuario.delete({ where: { id: u.id } })
            eliminados++
          }
        } catch (err) {
          logger.error({ err, usuarioId: u.id }, '[LimpiarUsuariosHuerfanosJob] Error verificando/eliminando usuario:')
        }
      }

      if (eliminados > 0) {
        logger.info(`[LimpiarUsuariosHuerfanosJob] Limpieza completada: ${eliminados} usuario(s) huérfano(s) eliminado(s).`)
      }
      return eliminados
    } catch (error) {
      logger.error({ err: error }, '[LimpiarUsuariosHuerfanosJob] Error durante la ejecución del job:')
      return 0
    }
  }

  static init() {
    // Ejecutar todos los días a las 04:00 AM
    cron.schedule('0 4 * * *', async () => {
      logger.info('[CRON] Iniciando limpieza de usuarios huérfanos...')
      await LimpiarUsuariosHuerfanosJob.runCleanup()
    })
  }
}
