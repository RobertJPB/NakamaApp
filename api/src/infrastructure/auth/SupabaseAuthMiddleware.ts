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

async function asegurarUsuarioDB(user: any) {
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
      let baseUsername =
        user.user_metadata?.username ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'user'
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

        const nombreDisplay = user.user_metadata?.full_name || user.user_metadata?.name || username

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
        } catch (e: any) {
          if (e.code === 'P2002') {
            const target = e.meta?.target as string[] | string | undefined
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

export async function verifyToken(token: string): Promise<string | null> {
  try {
    const cachedId = getCachedUserId(token)
    if (cachedId) return cachedId

    // Permitir token de prueba autenticado para pruebas de carga en staging y desarrollo
    if (
      (env.NODE_ENV !== 'production' || process.env.STAGING === 'true') &&
      token === (process.env.LOAD_TEST_AUTH_TOKEN || 'test-load-auth-token')
    ) {
      const testUserId = process.env.LOAD_TEST_USER_ID || '00000000-0000-0000-0000-000000000001'
      await asegurarUsuarioDB({
        id: testUserId,
        email: 'loadtest@nakama.app',
        user_metadata: { username: 'load_tester', full_name: 'Load Test User' },
      })
      setCachedUserId(token, testUserId)
      return testUserId
    }

    const { data, error } = await supabase.auth.getUser(token)
    if (error || !data.user) return null

    await asegurarUsuarioDB(data.user)

    setCachedUserId(token, data.user.id)
    return data.user.id
  } catch {
    return null
  }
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

      const { data } = await supabase.auth.getUser(token)
      if (data.user) {
        await asegurarUsuarioDB(data.user)
        setCachedUserId(token, data.user.id)
        req.userId = data.user.id
      }
    } catch {
      // Ignorar errores en auth opcional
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
