import { Request, Response, NextFunction } from 'express'
import { createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { prisma } from '../database/prisma/client'
import { env } from '../../config/env'
import { logger } from '../../config/logger'

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY)

export interface AuthRequest extends Request {
  userId?: string
  terminosValidos?: boolean
}

// No guardamos el JWT crudo como clave del Map: solo su hash SHA-256.
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

interface CacheEntry {
  userId: string
  terminosValidos: boolean
  expiresAt: number
}
const authCache = new Map<string, CacheEntry>()
const CACHE_TTL_MS = 1000 * 60 * 5 // 5 minutos

function getCachedUser(token: string): { userId: string; terminosValidos: boolean } | null {
  const key = hashToken(token)
  const entry = authCache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    authCache.delete(key)
    return null
  }
  return { userId: entry.userId, terminosValidos: entry.terminosValidos }
}

function setCachedUser(token: string, userId: string, terminosValidos: boolean) {
  authCache.set(hashToken(token), {
    userId,
    terminosValidos,
    expiresAt: Date.now() + CACHE_TTL_MS,
  })
  // Limpieza simple periódica (cada 1000 accesos para evitar fugas lentas)
  if (authCache.size > 5000) {
    const now = Date.now()
    for (const [key, val] of authCache.entries()) {
      if (now > val.expiresAt) {
        authCache.delete(key)
      }
    }
  }
}

export function invalidateUserAuthCache(userId: string) {
  for (const [key, val] of authCache.entries()) {
    if (val.userId === userId) {
      authCache.delete(key)
    }
  }
}

import { emergencyKillSwitch } from '../services/EmergencyKillSwitchService'
import { CURRENT_TERMS_VERSION } from '../../config/legal'

const pendingUserCreations = new Map<string, Promise<boolean>>()

async function asegurarUsuarioDB(
  user:
    | {
        id: string
        email?: string
        user_metadata?: Record<string, unknown>
      }
    | null
    | undefined
): Promise<boolean> {
  if (!user) return false

  if (pendingUserCreations.has(user.id)) {
    return pendingUserCreations.get(user.id)!
  }

  const promise = (async (): Promise<boolean> => {
    const usuarioExistente = await prisma.usuario.findUnique({
      where: { id: user.id },
      select: { id: true, terminosVersion: true, edadConfirmada: true },
    })

    if (usuarioExistente) {
      return Boolean(
        usuarioExistente.terminosVersion === CURRENT_TERMS_VERSION &&
        usuarioExistente.edadConfirmada === true
      )
    }

    // 1. Verificar si el registro de nuevos usuarios está deshabilitado por interruptor de emergencia
    const registroActivo = await emergencyKillSwitch.isFeatureEnabled('REGISTRO')
    if (!registroActivo) {
      throw new AuthInfraError(
        'El registro de nuevos usuarios está temporalmente suspendido por mantenimiento'
      )
    }

    const meta = user.user_metadata || {}

    // 2. Verificación de edad mínima obligatoria.
    // Si la cuenta no trae la confirmación (OAuth, cuentas antiguas), el perfil se crea con términos
    // pendientes: requireTermsAccepted bloquea toda escritura y el frontend muestra el modal de
    // aceptación (edad + términos) vía /me/aceptar-terminos.
    const edadConfirmada = meta.edad_confirmada === true
    if (!edadConfirmada) {
      logger.warn(
        { userId: user.id },
        '[asegurarUsuarioDB] Registro sin confirmación de edad: perfil creado con términos pendientes'
      )
    }

    // 3. Evidencia legal inmutable: la hora de aceptación SIEMPRE proviene del servidor (no manipulable por cliente)
    const terminosAceptadosEn = edadConfirmada ? new Date() : null
    const terminosVersion = edadConfirmada ? CURRENT_TERMS_VERSION : null

    // Generar un username limpio y único
    const metaUsername = typeof meta.username === 'string' ? meta.username : undefined
    const metaName = typeof meta.name === 'string' ? meta.name : undefined
    const metaFullName = typeof meta.full_name === 'string' ? meta.full_name : undefined

    let baseUsername = metaUsername || metaName || user.email?.split('@')[0] || 'user'
    baseUsername = baseUsername.toLowerCase().replace(/[^a-z0-9_]/g, '')
    if (baseUsername.length < 3) {
      baseUsername = 'user_' + baseUsername
    }
    baseUsername = baseUsername.substring(0, 45)

    let success = false
    let attempt = 0

    while (!success && attempt < 5) {
      attempt++
      let username = baseUsername
      let counter = 1
      while (true) {
        const colision = await prisma.usuario.findUnique({ where: { username } })
        if (!colision) break
        username = `${baseUsername}_${counter}`
        counter++
      }

      const nombreDisplay = metaFullName || metaName || username

      try {
        await prisma.usuario.create({
          data: {
            id: user.id,
            email: user.email || `${user.id}@placeholder.com`,
            username,
            nombreDisplay,
            avatarUrl: null, // No importar avatar de Google por defecto
            terminosAceptadosEn,
            terminosVersion,
            edadConfirmada,
          },
        })
        success = true
      } catch (e: unknown) {
        const prismaErr = e as { code?: string; meta?: { target?: string[] | string } }
        if (prismaErr.code === 'P2002') {
          const target = prismaErr.meta?.target
          const targetStr = Array.isArray(target) ? target.join(',') : target || ''

          if (targetStr.includes('id')) {
            success = true
            break
          } else if (targetStr.includes('email')) {
            // El email ya existe (quizás borró su cuenta en Supabase pero no en Postgres).
            // Usamos un email alternativo para permitirle entrar.
            user.email = `${user.id}@placeholder.com`
          } else {
            // Colisión de username. El bucle while intentará de nuevo con el contador incrementado.
          }
        } else {
          throw e
        }
      }
    }

    return Boolean(terminosVersion === CURRENT_TERMS_VERSION && edadConfirmada === true)
  })()

  pendingUserCreations.set(user.id, promise)

  try {
    return await promise
  } finally {
    // Mantener la promesa cacheada por unos segundos para capturar todas las peticiones simultáneas iniciales
    setTimeout(() => pendingUserCreations.delete(user.id), 5000)
  }
}

export class AuthInfraError extends Error {
  constructor(
    message: string,
    public readonly originalError?: unknown
  ) {
    super(message)
    this.name = 'AuthInfraError'
  }
}

export function isAuthInfrastructureError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const err = error as Record<string, unknown>
  const status = typeof err.status === 'number' ? err.status : undefined
  const name = typeof err.name === 'string' ? err.name : ''
  const message = typeof err.message === 'string' ? err.message.toLowerCase() : ''
  const code = typeof err.code === 'string' ? err.code.toLowerCase() : ''

  const cause = (err.cause || {}) as Record<string, unknown>
  const causeMsg = typeof cause.message === 'string' ? cause.message.toLowerCase() : ''
  const causeCode = typeof cause.code === 'string' ? cause.code.toLowerCase() : ''

  // 1. Supabase AuthRetryableFetchError, status 0 o status 429 (rate limit del proveedor)
  if (name === 'AuthRetryableFetchError' || status === 0 || status === 429) return true

  // 2. Errores HTTP 5xx del servidor de Supabase
  if (status !== undefined && status >= 500) return true

  // 3. Errores de socket/red/timeout en fetch/node/undici
  const infraIndicators = [
    'fetch failed',
    'network',
    'timeout',
    'timed out',
    'econnrefused',
    'econnreset',
    'etimedout',
    'und_err',
    'aborted',
    'aborterror',
    'rate limit',
    'too many requests',
    'upstream',
    'bad gateway',
    'gateway timeout',
    'service unavailable',
  ]

  for (const ind of infraIndicators) {
    if (
      message.includes(ind) ||
      code.includes(ind) ||
      causeMsg.includes(ind) ||
      causeCode.includes(ind)
    ) {
      return true
    }
  }

  // 4. Helper oficial de Supabase Auth si existe en el runtime
  const authHelper = supabase.auth as { isAuthRetryableFetchError?: (err: unknown) => boolean }
  if (typeof authHelper.isAuthRetryableFetchError === 'function') {
    return authHelper.isAuthRetryableFetchError(error)
  }

  return false
}

export interface VerifyTokenResult {
  userId: string
  terminosValidos: boolean
}

export async function verifyTokenWithTerms(token: string): Promise<VerifyTokenResult | null> {
  const cached = getCachedUser(token)
  if (cached) return cached

  let authResult: Awaited<ReturnType<typeof supabase.auth.getUser>>
  try {
    // Timeout de seguridad de 5 segundos para evitar que peticiones lentas o caídas de WAN dejen colgadas conexiones
    const userPromise = supabase.auth.getUser(token)
    let timerId: NodeJS.Timeout | undefined
    const timeoutPromise = new Promise<never>((_, reject) => {
      timerId = setTimeout(() => {
        reject(new Error('Timeout de red validando sesión con Supabase (5000ms excedido)'))
      }, 5000)
      if (typeof timerId.unref === 'function') timerId.unref()
    })

    authResult = await Promise.race([userPromise, timeoutPromise]).finally(() => {
      if (timerId) clearTimeout(timerId)
    })
  } catch (netErr: unknown) {
    // Error de red, fetch o timeout contactando con Supabase -> Debe devolver 503, jamás 401
    throw new AuthInfraError(
      'Fallo de red o timeout contactando proveedor de autenticación',
      netErr
    )
  }

  const { data, error } = authResult

  if (error) {
    // Si Supabase devuelve AuthRetryableFetchError (status 0), 429, 5xx o fallo de red -> infra error
    if (isAuthInfrastructureError(error)) {
      const errObj = error as { status?: number; name?: string }
      const status = errObj.status ?? 0
      const name = errObj.name || 'AuthRetryableFetchError'
      throw new AuthInfraError(
        `Fallo de infraestructura en proveedor de auth (${name} status: ${status})`,
        error
      )
    }
    // Si es 400/401/etc. legítimo (token revocado o manipulado), el token es inválido
    return null
  }

  if (!data?.user) {
    return null
  }

  let terminosValidos = false
  // Asegurar persistencia del usuario en Postgres y cargar estado de términos
  try {
    terminosValidos = await asegurarUsuarioDB(data.user)
  } catch (dbErr: unknown) {
    // Timeout en pooler de conexiones de Postgres, caída de base de datos, etc.
    logger.warn(
      { err: dbErr, userId: data.user.id },
      '[verifyToken] Fallo al asegurar usuario en BD por infraestructura'
    )
    throw new AuthInfraError(
      'Error de infraestructura de base de datos durante validación de sesión',
      dbErr
    )
  }

  setCachedUser(token, data.user.id, terminosValidos)
  return { userId: data.user.id, terminosValidos }
}

export async function verifyToken(token: string): Promise<string | null> {
  const res = await verifyTokenWithTerms(token)
  return res ? res.userId : null
}

export const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'Token requerido' })

  try {
    const authData = await verifyTokenWithTerms(token)
    if (!authData) return res.status(401).json({ error: 'Token inválido o expirado' })

    req.userId = authData.userId
    req.terminosValidos = authData.terminosValidos
    next()
  } catch (err) {
    if (err instanceof AuthInfraError) {
      logger.warn(
        { err: err.originalError || err, path: req.path },
        '[authMiddleware] Fallo de infraestructura en verificación de auth -> Devolviendo HTTP 503'
      )
      res.setHeader('Retry-After', '1')
      return res.status(503).json({
        error:
          'Servicio de autenticación no disponible temporalmente. Intente nuevamente en unos instantes.',
      })
    }
    next(err)
  }
}

export const authOpcional = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (token) {
    try {
      const cached = getCachedUser(token)
      if (cached) {
        req.userId = cached.userId
        req.terminosValidos = cached.terminosValidos
        return next()
      }

      const authData = await verifyTokenWithTerms(token)
      if (authData) {
        req.userId = authData.userId
        req.terminosValidos = authData.terminosValidos
      }
    } catch {
      // Ignorar errores en auth opcional para permitir navegación pública degradada
    }
  }
  next()
}

export const requireAdmin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  // Primero debe estar autenticado (llamar authMiddleware antes o confiar en que req.userId existe)
  if (!req.userId) {
    return res.status(401).json({ error: 'No autenticado' })
  }

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id: req.userId },
      select: { rol: true },
    })

    if (!usuario || usuario.rol !== 'ADMIN') {
      return res.status(403).json({ error: 'No tienes permisos de administrador' })
    }

    next()
  } catch (error) {
    logger.error({ err: error }, '[requireAdmin] Error:')
    res.status(500).json({ error: 'Error verificando permisos' })
  }
}
