import { describe, it, expect } from 'vitest'
import { envSchema } from '../../config/env'

describe('Env Schema Validation - DISABLE_CACHE Protection', () => {
  const baseValidEnv = {
    NODE_ENV: 'development',
    PORT: '4000',
    DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/test',
    SUPABASE_URL: 'https://test.supabase.co',
    SUPABASE_ANON_KEY: 'test-anon-key',
  }

  it('permite DISABLE_CACHE=true en entorno de desarrollo', () => {
    const result = envSchema.safeParse({
      ...baseValidEnv,
      NODE_ENV: 'development',
      DISABLE_CACHE: 'true',
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.DISABLE_CACHE).toBe(true)
    }
  })

  it('permite DISABLE_CACHE=true en entorno de test', () => {
    const result = envSchema.safeParse({
      ...baseValidEnv,
      NODE_ENV: 'test',
      DISABLE_CACHE: 'true',
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.DISABLE_CACHE).toBe(true)
    }
  })

  it('RECHAZA estrictamente DISABLE_CACHE=true cuando NODE_ENV=production (refine de protección)', () => {
    const result = envSchema.safeParse({
      ...baseValidEnv,
      NODE_ENV: 'production',
      SUPABASE_SERVICE_ROLE_KEY: 'service-key',
      CRON_SECRET: 'cron-secret',
      DISABLE_CACHE: 'true',
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path.includes('DISABLE_CACHE'))
      expect(issue).toBeDefined()
      expect(issue?.message).toContain('DISABLE_CACHE no puede habilitarse en producción')
    }
  })

  it('transforma valor no provisto o falso a boolean false', () => {
    const resultSinVar = envSchema.safeParse({
      ...baseValidEnv,
    })
    expect(resultSinVar.success).toBe(true)
    if (resultSinVar.success) {
      expect(resultSinVar.data.DISABLE_CACHE).toBe(false)
    }

    const resultFalso = envSchema.safeParse({
      ...baseValidEnv,
      DISABLE_CACHE: 'false',
    })
    expect(resultFalso.success).toBe(true)
    if (resultFalso.success) {
      expect(resultFalso.data.DISABLE_CACHE).toBe(false)
    }
  })
})
