import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { IAuthService } from '../../domain/services/IAuthService'
import { env } from '../../config/env'
import { logger } from '../../utils/logger'

export class SupabaseAuthService implements IAuthService {
  private supabaseAdmin: SupabaseClient | null = null

  constructor() {
    if (env.SUPABASE_SERVICE_ROLE_KEY) {
      this.supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    }
  }

  async deleteUser(userId: string): Promise<void> {
    if (!this.supabaseAdmin) {
      logger.warn('SUPABASE_SERVICE_ROLE_KEY no está configurado, saltando eliminación de Supabase Auth.')
      return
    }

    try {
      const { error } = await this.supabaseAdmin.auth.admin.deleteUser(userId)
      if (error) {
        logger.error({ err: error }, `[SupabaseAuthService] Error borrando usuario ${userId}`)
        // Let it throw or just log? The user is deleted from Prisma DB via cascade anyway,
        // but if it fails in Auth we might have an orphaned auth account. Let's throw so the tx aborts?
        // Wait, EliminarCuenta right now doesn't use a transaction for Supabase vs Prisma, it just calls delete.
        // It's better to throw to let the user know.
        throw new Error('No se pudo eliminar el usuario de Supabase Auth')
      }
      logger.info(`[SupabaseAuthService] Usuario ${userId} eliminado de Supabase Auth`)
    } catch (error) {
      logger.error({ err: error }, `[SupabaseAuthService] Excepción borrando usuario ${userId}`)
      throw error
    }
  }
}
