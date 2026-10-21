import { getSharedRedisClient } from '../cache/redisClient'
import { logger } from '../../config/logger'

export type KillSwitchFeature = 'REGISTRO' | 'RESENAS' | 'COMUNIDADES'

export interface KillSwitchStatus {
  REGISTRO: boolean
  RESENAS: boolean
  COMUNIDADES: boolean
}

const REDIS_KEY = 'nakama:kill_switches'

export class EmergencyKillSwitchService {
  // Estado local en memoria con caché de 3 segundos para evitar consultas continuas a Redis
  private localState: KillSwitchStatus = {
    REGISTRO: process.env.KILLSWITCH_DISABLE_REGISTRO !== 'true',
    RESENAS: process.env.KILLSWITCH_DISABLE_RESENAS !== 'true',
    COMUNIDADES: process.env.KILLSWITCH_DISABLE_COMUNIDADES !== 'true',
  }
  private lastFetched = 0
  private readonly CACHE_TTL_MS = 3000

  async isFeatureEnabled(feature: KillSwitchFeature): Promise<boolean> {
    // Si la variable de entorno explícitamente desactiva la función, tiene prioridad
    if (feature === 'REGISTRO' && process.env.KILLSWITCH_DISABLE_REGISTRO === 'true') return false
    if (feature === 'RESENAS' && process.env.KILLSWITCH_DISABLE_RESENAS === 'true') return false
    if (feature === 'COMUNIDADES' && process.env.KILLSWITCH_DISABLE_COMUNIDADES === 'true')
      return false

    await this.refreshStateIfStale()
    return this.localState[feature] ?? true
  }

  async setFeatureEnabled(feature: KillSwitchFeature, enabled: boolean): Promise<void> {
    this.localState[feature] = enabled
    this.lastFetched = Date.now()

    logger.warn(
      { feature, enabled },
      `[EmergencyKillSwitch] Estado de función alterado: ${feature} -> ${enabled ? 'HABILITADA' : 'DESACTIVADA'}`
    )

    try {
      const redis = getSharedRedisClient()
      if (redis) {
        await redis.set(REDIS_KEY, JSON.stringify(this.localState))
      }
    } catch (err) {
      logger.warn(
        { err },
        '[EmergencyKillSwitch] No se pudo persistir estado en Redis, usando memoria'
      )
    }
  }

  async getAllStates(): Promise<KillSwitchStatus> {
    await this.refreshStateIfStale()
    return {
      REGISTRO:
        process.env.KILLSWITCH_DISABLE_REGISTRO === 'true' ? false : this.localState.REGISTRO,
      RESENAS: process.env.KILLSWITCH_DISABLE_RESENAS === 'true' ? false : this.localState.RESENAS,
      COMUNIDADES:
        process.env.KILLSWITCH_DISABLE_COMUNIDADES === 'true' ? false : this.localState.COMUNIDADES,
    }
  }

  private async refreshStateIfStale(): Promise<void> {
    const now = Date.now()
    if (now - this.lastFetched < this.CACHE_TTL_MS) return

    this.lastFetched = now
    try {
      const redis = getSharedRedisClient()
      if (redis) {
        const data = await redis.get(REDIS_KEY)
        if (data) {
          const parsed = JSON.parse(data) as Partial<KillSwitchStatus>
          this.localState = {
            REGISTRO: parsed.REGISTRO ?? true,
            RESENAS: parsed.RESENAS ?? true,
            COMUNIDADES: parsed.COMUNIDADES ?? true,
          }
        }
      }
    } catch {
      // Ignorar fallo de Redis y usar estado en memoria
    }
  }
}

export const emergencyKillSwitch = new EmergencyKillSwitchService()
