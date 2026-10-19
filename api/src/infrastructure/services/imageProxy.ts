import http from 'node:http'
import https from 'node:https'
import dns from 'node:dns'
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { DomainError } from '../../domain/errors/DomainError'

const DOMINIOS_PERMITIDOS = [
  'anilist.co',
  'media.kitsu.io',
  'media.kitsu.app',
  's3.amazonaws.com',
  'cdn.myanimelist.net',
  'ramenparados.com',
  'pfps.gg',
  'ui-avatars.com',
  'shikimori.one',
  'shikimori.me',
]

const PERMITTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']

const TAMANO_MAX_IMAGEN = 10 * 1024 * 1024 // 10 MB
const TIMEOUT_MS = 8000
const MAX_REDIRECTS = 3

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

function hostPermitido(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '')
  return DOMINIOS_PERMITIDOS.some((dominio) => host === dominio || host.endsWith(`.${dominio}`))
}

function esIpPrivada(ip: string): boolean {
  const version = isIP(ip)

  if (version === 4) {
    const [a, b, c] = ip.split('.').map(Number)
    if (a === 10) return true
    if (a === 127) return true
    if (a === 0) return true
    if (a === 169 && b === 254) return true // link-local
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 100 && b >= 64 && b <= 127) return true // CGNAT
    if (a === 192 && b === 0 && c === 0) return true // IETF reservado
    if (a >= 224) return true // multicast y reservado
    return false
  }

  if (version === 6) {
    const lower = ip.toLowerCase()
    if (lower === '::' || lower === '::1') return true
    if (lower.startsWith('::ffff:')) {
      return esIpPrivada(lower.replace('::ffff:', '').split('%')[0])
    }
    if (/^fc|^fd/.test(lower)) return true // ULA fc00::/7
    if (/^fe[89ab]/.test(lower)) return true // link-local fe80::/10
    if (lower.startsWith('64:ff9b:')) return true // NAT64
    return false
  }

  return true
}

async function validarUrl(url: string): Promise<URL> {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new DomainError('URL inválida', 400)
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new DomainError('Solo se permiten URLs http/https', 400)
  }

  if (!hostPermitido(parsed.hostname)) {
    throw new DomainError('Dominio no permitido', 403)
  }

  try {
    const direcciones = await lookup(parsed.hostname, { all: true, verbatim: true })
    if (direcciones.some((d) => esIpPrivada(d.address))) {
      throw new DomainError('La URL apunta a una dirección privada', 403)
    }
  } catch (error) {
    if (error instanceof DomainError) throw error
    throw new DomainError('No se pudo resolver el dominio', 403)
  }

  return parsed
}

function fetchSingleRequest(
  urlValida: URL
): Promise<{ statusCode?: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const client = urlValida.protocol === 'https:' ? https : http

    // Validar IP resuelta en DNS ANTES de iniciar la conexión TCP (previene GET ciegos a IPs privadas)
    const customLookup: http.RequestOptions['lookup'] = (
      hostname: string,
      options: unknown,
      callback: (
        err: NodeJS.ErrnoException | null,
        address: string | dns.LookupAddress[],
        family?: number
      ) => void
    ) => {
      dns.lookup(hostname, options as dns.LookupOptions, (err, address, family) => {
        if (err) return callback(err, address, family)

        if (Array.isArray(address)) {
          if (address.some((item) => esIpPrivada(item.address))) {
            return callback(
              Object.assign(new Error('La dirección IP resuelta es privada'), {
                code: 'EADDRNOTAVAIL',
              }),
              address,
              family
            )
          }
        } else if (typeof address === 'string') {
          if (esIpPrivada(address)) {
            return callback(
              Object.assign(new Error('La dirección IP resuelta es privada'), {
                code: 'EADDRNOTAVAIL',
              }),
              address,
              family
            )
          }
        }

        callback(null, address, family)
      })
    }

    const req = client.get(
      urlValida.toString(),
      {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        },
        lookup: customLookup,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
      (res) => {
        const contentLength = Number(res.headers['content-length'] || '0')
        if (contentLength > TAMANO_MAX_IMAGEN) {
          res.destroy()
          return reject(new DomainError('La imagen excede el tamaño permitido', 413))
        }

        const chunks: Buffer[] = []
        let totalBytes = 0

        res.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length
          if (totalBytes > TAMANO_MAX_IMAGEN) {
            res.destroy()
            return reject(new DomainError('La imagen excede el tamaño permitido', 413))
          }
          chunks.push(chunk)
        })

        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks),
          })
        })

        res.on('error', (err) => {
          reject(err)
        })
      }
    )

    // Doble verificación: comprobar socket.remoteAddress al conectar por defensa en profundidad
    req.on('socket', (socket) => {
      socket.on('connect', () => {
        const remoteIp = socket.remoteAddress
        if (remoteIp && esIpPrivada(remoteIp)) {
          socket.destroy(new DomainError('La conexión remota apunta a una IP privada', 403))
        }
      })
    })

    req.on('error', (err: Error & { code?: string }) => {
      if (err instanceof DomainError) {
        return reject(err)
      }
      if (err?.name === 'AbortError' || err?.code === 'ABORT_ERR') {
        return reject(new DomainError('Tiempo de espera agotado', 504))
      }
      if (err?.message?.includes('privada') || err?.code === 'EADDRNOTAVAIL') {
        return reject(new DomainError('La URL apunta a una IP privada', 403))
      }
      reject(new DomainError('No se pudo cargar la imagen', 502))
    })
  })
}

export async function obtenerImagenProtegida(
  url: string
): Promise<{ buffer: Buffer; contentType: string | null }> {
  let currentUrl = url
  let redirectsCount = 0

  while (redirectsCount <= MAX_REDIRECTS) {
    const urlValida = await validarUrl(currentUrl)
    const { statusCode, headers, body } = await fetchSingleRequest(urlValida)

    // Manejo de redirecciones manuales y seguras
    if (statusCode && [301, 302, 303, 307, 308].includes(statusCode)) {
      const location = headers.location
      if (!location) {
        throw new DomainError('Redirección sin encabezado Location', 502)
      }

      currentUrl = new URL(location, urlValida).toString()
      redirectsCount++
      continue
    }

    if (!statusCode || statusCode < 200 || statusCode >= 300) {
      throw new DomainError(
        `El servidor remoto respondió con el estado ${statusCode ?? 'desconocido'}`,
        502
      )
    }

    // Validación estricta de Content-Type
    const rawContentType = headers['content-type']
    const contentType = Array.isArray(rawContentType) ? rawContentType[0] : rawContentType
    const normalizedType = contentType?.toLowerCase().split(';')[0].trim() || ''

    if (!PERMITTED_IMAGE_TYPES.includes(normalizedType)) {
      throw new DomainError(
        `Tipo de contenido no permitido (${normalizedType || 'desconocido'}). Solo se permiten imágenes rasterizadas seguras.`,
        415
      )
    }

    return {
      buffer: body,
      contentType: normalizedType,
    }
  }

  throw new DomainError('Demasiadas redirecciones al obtener la imagen', 502)
}
