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
      logger.error(
        'SUPABASE_SERVICE_ROLE_KEY no está configurado: no se puede eliminar el usuario de Auth.'
      )
      throw new Error(
        'SUPABASE_SERVICE_ROLE_KEY no configurado: no se puede eliminar la cuenta de Auth'
      )
    }

    const { error } = await this.supabaseAdmin.auth.admin.deleteUser(userId)
    if (error) {
      // Idempotente: si ya no existe en Auth (reintento tras fallo en BD), seguimos.
      const yaNoExiste =
        (error as { status?: number }).status === 404 ||
        (error as { code?: string }).code === 'user_not_found' ||
        /user not found/i.test(error.message)
      if (yaNoExiste) {
        logger.info(`[SupabaseAuthService] Usuario ${userId} ya no existe en Auth`)
        return
      }
      logger.error({ err: error }, `[SupabaseAuthService] Error borrando usuario ${userId}`)
      throw new Error('No se pudo eliminar el usuario de Supabase Auth')
    }
    logger.info(`[SupabaseAuthService] Usuario ${userId} eliminado de Supabase Auth`)
  }
}
