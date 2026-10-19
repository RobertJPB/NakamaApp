import { Request, Response, NextFunction } from 'express'
import { createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { prisma } from '../database/prisma/client'
import { env } from '../../config/env'
import { logger } from '../../config/logger'

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY)

export interface AuthRequest extends Request {
  userId?: string
}

// No guardamos el JWT crudo como clave del Map: solo su hash SHA-256.
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

interface CacheEntry {
  userId: string
  expiresAt: number
}
const authCache = new Map<string, CacheEntry>()
const CACHE_TTL_MS = 1000 * 60 * 5 // 5 minutos

function getCachedUserId(token: string): string | null {
  const key = hashToken(token)
  const entry = authCache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    authCache.delete(key)
    return null
  }
  return entry.userId
}

function setCachedUserId(token: string, userId: string) {
  authCache.set(hashToken(token), {
    userId,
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

const pendingUserCreations = new Map<string, Promise<void>>()

async function asegurarUsuarioDB(
  user:
    | {
        id: string
        email?: string
        user_metadata?: Record<string, unknown>
      }
    | null
    | undefined
) {
  if (!user) return

  if (pendingUserCreations.has(user.id)) {
    return pendingUserCreations.get(user.id)
  }

  const promise = (async () => {
    const usuarioExistente = await prisma.usuario.findUnique({
      where: { id: user.id },
    })

    if (!usuarioExistente) {
      // Generar un username limpio y único
      const meta = user.user_metadata || {}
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
    }
  })()

  pendingUserCreations.set(user.id, promise)

  try {
    await promise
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

  // 1. Supabase AuthRetryableFetchError o status 0 (fallo de red / fetch / timeout)
  if (name === 'AuthRetryableFetchError' || status === 0) return true

  // 2. Errores HTTP 5xx del servidor de Supabase
  if (status !== undefined && status >= 500) return true

  // 3. Errores de socket/red comunes en fetch/node
  if (
    message.includes('fetch failed') ||
    message.includes('network') ||
    message.includes('timeout') ||
    message.includes('econnrefused') ||
    message.includes('econnreset')
  ) {
    return true
  }

  // 4. Helper oficial de Supabase Auth si existe en el runtime
  const authHelper = supabase.auth as { isAuthRetryableFetchError?: (err: unknown) => boolean }
  if (typeof authHelper.isAuthRetryableFetchError === 'function') {
    return authHelper.isAuthRetryableFetchError(error)
  }

  return false
}

export async function verifyToken(token: string): Promise<string | null> {
  const cachedId = getCachedUserId(token)
  if (cachedId) return cachedId

  let authResult: Awaited<ReturnType<typeof supabase.auth.getUser>>
  try {
    authResult = await supabase.auth.getUser(token)
  } catch (netErr: unknown) {
    // Error de red, fetch o timeout contactando con Supabase
    throw new AuthInfraError('Fallo de red contactando proveedor de autenticación', netErr)
  }

  const { data, error } = authResult

  if (error) {
    // Si Supabase devuelve AuthRetryableFetchError (status 0), 5xx o fallo de red -> infra error
    if (isAuthInfrastructureError(error)) {
      const errObj = error as { status?: number; name?: string }
      const status = errObj.status ?? 0
      const name = errObj.name || 'AuthRetryableFetchError'
      throw new AuthInfraError(
        `Fallo de infraestructura en proveedor de auth (${name} status: ${status})`,
        error
      )
    }
    // Si es 400/401/etc., el token es efectivamente inválido o expiró
    return null
  }

  if (!data?.user) {
    return null
  }

  // Asegurar persistencia del usuario en Postgres
  try {
    await asegurarUsuarioDB(data.user)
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

  setCachedUserId(token, data.user.id)
  return data.user.id
}

export const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'Token requerido' })

  try {
    const userId = await verifyToken(token)
    if (!userId) return res.status(401).json({ error: 'Token inválido o expirado' })

    req.userId = userId
    next()
  } catch (err) {
    if (err instanceof AuthInfraError) {
      logger.warn(
        { err: err.originalError || err, path: req.path },
        '[authMiddleware] Fallo de infraestructura en verificación de auth -> Devolviendo HTTP 503'
      )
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
      const cachedId = getCachedUserId(token)
      if (cachedId) {
        req.userId = cachedId
        return next()
      }

      const userId = await verifyToken(token)
      if (userId) {
        req.userId = userId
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
