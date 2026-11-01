import { getSharedRedisClient } from '../cache/redisClient'
import { logger } from '../../config/logger'

export type KillSwitchFeature = 'REGISTRO' | 'RESENAS' | 'COMUNIDADES'

export interface KillSwitchStatus {
  REGISTRO: boolean
  RESENAS: boolean
  COMUNIDADES: boolean
}

/**
 * Clave del hash Redis. Cada flag ocupa un campo independiente para evitar
 * la condición de carrera donde dos instancias que modifican flags distintos
 * se pisaban mutuamente al serializar/deserializar el objeto completo.
 *
 * Esquema (Redis Hash):
 *   HSET nakama:kill_switches REGISTRO  "1"  (habilitado)
 *   HSET nakama:kill_switches RESENAS   "0"  (desactivado)
 *   HSET nakama:kill_switches COMUNIDADES "1"
 */
const REDIS_HASH_KEY = 'nakama:kill_switches'

/** Codifica boolean → "1" / "0" para el hash Redis */
const boolToField = (v: boolean): string => (v ? '1' : '0')
/** Decodifica campo del hash → boolean; valor ausente = habilitado por defecto */
const fieldToBool = (v: string | null | undefined): boolean => v !== '0'

export class EmergencyKillSwitchService {
  /** Estado local en memoria con caché de 3 s para evitar consultas continuas a Redis */
  private localState: KillSwitchStatus = {
    REGISTRO: process.env.KILLSWITCH_DISABLE_REGISTRO !== 'true',
    RESENAS: process.env.KILLSWITCH_DISABLE_RESENAS !== 'true',
    COMUNIDADES: process.env.KILLSWITCH_DISABLE_COMUNIDADES !== 'true',
  }
  private lastFetched = 0
  private readonly CACHE_TTL_MS = 3000

  async isFeatureEnabled(feature: KillSwitchFeature): Promise<boolean> {
    // Las variables de entorno tienen prioridad sobre Redis
    if (feature === 'REGISTRO' && process.env.KILLSWITCH_DISABLE_REGISTRO === 'true') return false
    if (feature === 'RESENAS' && process.env.KILLSWITCH_DISABLE_RESENAS === 'true') return false
    if (feature === 'COMUNIDADES' && process.env.KILLSWITCH_DISABLE_COMUNIDADES === 'true')
      return false

    await this.refreshStateIfStale()
    return this.localState[feature] ?? true
  }

  /**
   * Escribe **solo el campo del flag modificado** en el hash Redis (HSET).
   * Así dos instancias pueden cambiar flags distintos simultáneamente sin pisarse.
   */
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
        // HSET escribe solo este campo; no toca los demás flags del hash
        await redis.hset(REDIS_HASH_KEY, feature, boolToField(enabled))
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
        // HGETALL devuelve todos los campos del hash en una sola operación
        const data = await redis.hgetall(REDIS_HASH_KEY)
        if (data && Object.keys(data).length > 0) {
          this.localState = {
            REGISTRO: fieldToBool(data['REGISTRO']),
            RESENAS: fieldToBool(data['RESENAS']),
            COMUNIDADES: fieldToBool(data['COMUNIDADES']),
          }
        }
      }
    } catch {
      // Ignorar fallo de Redis y usar estado en memoria
    }
  }
}

export const emergencyKillSwitch = new EmergencyKillSwitchService()
