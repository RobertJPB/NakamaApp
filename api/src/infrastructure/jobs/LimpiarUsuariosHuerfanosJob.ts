import { prisma } from '../database/prisma/client'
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

  static async runCleanup(maxDeletions = 50): Promise<number> {
    const admin = this.getAdminClient()
    if (!admin) {
      logger.warn(
        '[LimpiarUsuariosHuerfanosJob] SUPABASE_SERVICE_ROLE_KEY no está configurado, omitiendo limpieza.'
      )
      return 0
    }

    try {
      // Ignorar usuarios recién creados (< 15 minutos) para evitar carreras durante el registro
      const quinceMinutosAtras = new Date(Date.now() - 15 * 60 * 1000)
      const usuariosBD = await prisma.usuario.findMany({
        where: { creadoEn: { lt: quinceMinutosAtras } },
        select: { id: true, email: true },
        take: 100, // Procesar en lotes de máximo 100 a la vez
      })

      let eliminados = 0
      for (const u of usuariosBD) {
        if (eliminados >= maxDeletions) {
          logger.info(
            `[LimpiarUsuariosHuerfanosJob] Se alcanzó el límite máximo de borrados (${maxDeletions}) en este ciclo.`
          )
          break
        }

        try {
          const { data, error } = await admin.auth.admin.getUserById(u.id)

          // ÚNICAMENTE eliminar si Supabase Auth indica explícitamente que el usuario no existe (404 o user_not_found)
          // O si no hubo error pero data.user es null.
          const isNotFoundErr =
            error && (error.status === 404 || /not_found|not found/i.test(error.message || ''))
          const isUserMissing = !error && !data?.user

          if (isNotFoundErr || isUserMissing) {
            logger.info(
              { usuarioId: u.id, email: u.email },
              '[LimpiarUsuariosHuerfanosJob] Usuario huérfano confirmado (no existe en Auth). Eliminando de BD...'
            )
            await prisma.usuario.delete({ where: { id: u.id } })
            eliminados++
          } else if (error) {
            // Si hay un error de Auth (5xx, 429, fallo de red, clave inválida), ABORTAR borrado para este usuario por seguridad.
            logger.warn(
              { error, usuarioId: u.id, status: error.status },
              '[LimpiarUsuariosHuerfanosJob] Error de comunicación con Auth. NO se eliminará el usuario para evitar borrar datos reales.'
            )
          }
        } catch (err) {
          logger.error(
            { err, usuarioId: u.id },
            '[LimpiarUsuariosHuerfanosJob] Error de red o excepción inesperada. Omitiendo usuario:'
          )
        }
      }

      if (eliminados > 0) {
        logger.info(
          `[LimpiarUsuariosHuerfanosJob] Limpieza completada: ${eliminados} usuario(s) huérfano(s) eliminado(s).`
        )
      }
      return eliminados
    } catch (error) {
      logger.error(
        { err: error },
        '[LimpiarUsuariosHuerfanosJob] Error durante la ejecución del job:'
      )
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
