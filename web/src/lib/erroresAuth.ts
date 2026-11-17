/**
 * Traduce los errores de Supabase Auth a mensajes en español para el usuario.
 * Supabase devuelve textos en inglés ("Invalid login credentials", "missing email or phone"…):
 * nunca se muestran tal cual. Se reconoce primero por `code` y, si no lo hay, por el texto.
 */

export const MENSAJE_GENERICO = 'No se pudo completar la acción. Inténtalo de nuevo en unos minutos.'

const POR_CODIGO: Record<string, string> = {
  invalid_credentials: 'El correo o la contraseña no son correctos.',
  email_not_confirmed: 'Aún no has confirmado tu correo. Revisa tu bandeja de entrada (y la de spam).',
  user_not_found: 'No hay ninguna cuenta con ese correo.',
  user_already_exists: 'Ya existe una cuenta con ese correo. Prueba a iniciar sesión.',
  email_exists: 'Ya existe una cuenta con ese correo. Prueba a iniciar sesión.',
  weak_password: 'La contraseña es demasiado débil. Usa al menos 6 caracteres mezclando letras y números.',
  email_address_invalid: 'Ese correo no es válido.',
  validation_failed: 'Revisa el correo y la contraseña.',
  over_request_rate_limit: 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.',
  over_email_send_rate_limit: 'Hemos enviado demasiados correos a esa dirección. Espera unos minutos.',
  captcha_failed: 'No se pudo completar la verificación de seguridad. Vuelve a intentarlo.',
  signup_disabled: 'El registro está desactivado en este momento.',
  email_provider_disabled: 'El acceso con correo está desactivado en este momento.',
  provider_disabled: 'Este método de acceso está desactivado en este momento.',
  user_banned: 'Esta cuenta está suspendida.',
  session_expired: 'Tu sesión ha caducado. Vuelve a iniciar sesión.',
  same_password: 'La nueva contraseña debe ser distinta de la actual.',
}

// Respaldo por texto, para versiones de Supabase o errores que no traen `code`
const POR_TEXTO: [RegExp, string][] = [
  [/invalid login credentials/i, POR_CODIGO.invalid_credentials],
  [/email not confirmed/i, POR_CODIGO.email_not_confirmed],
  [/user already registered|already been registered/i, POR_CODIGO.user_already_exists],
  [/missing email or phone/i, 'Escribe tu correo electrónico.'],
  [/password should be at least|password is too short/i, 'La contraseña debe tener al menos 6 caracteres.'],
  [/weak password|password is known to be weak/i, POR_CODIGO.weak_password],
  [/unable to validate email address|invalid email|email address .* is invalid/i, POR_CODIGO.email_address_invalid],
  [/rate limit|too many requests|for security purposes, you can only request/i, POR_CODIGO.over_request_rate_limit],
  [/captcha/i, POR_CODIGO.captcha_failed],
  [/signups? not allowed|signup is disabled/i, POR_CODIGO.signup_disabled],
  [/failed to fetch|network ?error|load failed|networkerror/i, 'No hay conexión. Comprueba tu internet e inténtalo de nuevo.'],
]

interface ErrorConCodigo {
  code?: unknown
  status?: unknown
  message?: unknown
}

export function mensajeErrorAuth(error: unknown, porDefecto = MENSAJE_GENERICO): string {
  const e = (typeof error === 'object' && error !== null ? error : {}) as ErrorConCodigo
  const codigo = typeof e.code === 'string' ? e.code : ''
  const texto = typeof e.message === 'string' ? e.message : typeof error === 'string' ? error : ''

  if (codigo && POR_CODIGO[codigo]) return POR_CODIGO[codigo]
  for (const [patron, mensaje] of POR_TEXTO) {
    if (patron.test(texto)) return mensaje
  }
  if (e.status === 429) return POR_CODIGO.over_request_rate_limit
  return porDefecto
}

/** Error para lanzar desde los flujos de auth: su `message` ya es el texto en español */
export class ErrorAuth extends Error {
  constructor(error: unknown, porDefecto?: string) {
    super(mensajeErrorAuth(error, porDefecto))
    this.name = 'ErrorAuth'
  }
}
