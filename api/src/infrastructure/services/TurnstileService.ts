import { logger } from '../../config/logger'

export class TurnstileService {
  private readonly secretKey?: string

  constructor(secretKey?: string) {
    this.secretKey = secretKey || process.env.TURNSTILE_SECRET_KEY
  }

  async verifyToken(token?: string, remoteIp?: string): Promise<boolean> {
    // Si no está configurada la clave secreta (ej. en entornos locales de desarrollo o test sin Cloudflare),
    // se permite el paso para no bloquear el flujo de desarrollo.
    if (!this.secretKey) {
      return true
    }

    if (!token) {
      logger.warn('[Turnstile] Token de verificación ausente')
      return false
    }

    try {
      const formData = new URLSearchParams()
      formData.append('secret', this.secretKey)
      formData.append('response', token)
      if (remoteIp) {
        formData.append('remoteip', remoteIp)
      }

      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
      })

      if (!res.ok) {
        logger.warn({ status: res.status }, '[Turnstile] Error HTTP consultando endpoint de validación')
        return false
      }

      const outcome = (await res.json()) as { success: boolean; 'error-codes'?: string[] }
      if (!outcome.success) {
        logger.warn({ errors: outcome['error-codes'] }, '[Turnstile] Token inválido o fallido')
        return false
      }

      return true
    } catch (err) {
      logger.error({ err }, '[Turnstile] Excepción validando token con Cloudflare')
      return false
    }
  }
}

export const turnstileService = new TurnstileService()
