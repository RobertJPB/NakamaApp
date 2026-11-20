import { z } from 'zod'
import { BANNER_PRESET, MARCO_PRESET } from '../../domain/value-objects/PresetsPerfil'
import { IDS_MARCOS_PERFIL } from '../../domain/value-objects/CosmeticosPerfil'

const safeUrl = z
  .string()
  .url()
  .refine((u) => /^https?:\/\//.test(u), 'La URL debe usar http o https')

// Presets del editor de perfil (ver PresetsPerfil: formatos exactos, nada de texto libre)
const bannerPreset = z.string().regex(BANNER_PRESET, 'Banner no válido')
const marcoPreset = z.string().regex(MARCO_PRESET, 'Marco no válido')

export const registrarUsuarioSchema = z.object({
  id: z.string().min(1, 'El ID de Supabase es requerido'),
  email: z.string().email('Email inválido'),
  username: z
    .string()
    .min(3, 'El username debe tener al menos 3 caracteres')
    .max(20, 'El username es muy largo'),
  nombreDisplay: z.string().min(1, 'El nombre display es requerido').max(50, 'Nombre muy largo'),
  avatarUrl: safeUrl.optional().or(z.literal('')),
})

export const actualizarPerfilSchema = z.object({
  username: z.string().min(3).max(20).optional(),
  nombreDisplay: z.string().min(1).max(50).optional(),
  avatarUrl: safeUrl.optional().or(z.literal('')),
  bannerUrl: z.union([safeUrl, bannerPreset, z.literal('')]).optional(),
  marcoUrl: z.union([safeUrl, marcoPreset, z.literal('')]).optional(),
  marcoPerfil: z.union([z.enum(IDS_MARCOS_PERFIL), z.literal('')]).optional(),
  bio: z.string().max(500).optional(),
  sitioWeb: safeUrl.optional().or(z.literal('')),
  perfilPrivado: z.boolean().optional(),
  resenasPublicas: z.boolean().optional(),
  listasPublicas: z.boolean().optional(),
  logroDestacadoId: z.string().nullable().optional(),
  nameStyleConfig: z
    .object({
      color: z.string().optional(),
      gradient: z.string().optional(),
      animation: z.string().optional(),
    })
    .optional(),
})

export const crearResenaSchema = z.object({
  animeId: z.string().min(1),
  calificacion: z.number().min(1).max(10),
  contenido: z.string().max(3000).optional(),
  contieneSpoiler: z.boolean().optional(),
  esPublica: z.boolean().optional(),
  fechaVisto: z.string().optional(),
  etiquetas: z.array(z.string()).optional(),
})

export const postFeedSchema = z.object({
  contenido: z.string().max(2000).optional(),
  tema: z.string().max(100).optional(),
  soloAmigos: z.boolean().optional(),
  tipo: z.enum(['texto', 'encuesta', 'imagen']).optional(),
  opciones: z.array(z.string().max(100)).max(10).optional(),
  imagenUrl: safeUrl.optional().or(z.literal('')),
  titulo: z.string().max(200).optional(),
  seccion: z.string().optional(),
})

export const crearComunidadSchema = z.object({
  nombre: z.string().min(3, 'El nombre debe tener al menos 3 caracteres').max(50),
  descripcion: z.string().max(2000).optional(),
  imagenUrl: safeUrl.optional().or(z.literal('')),
  bannerUrl: safeUrl.optional().or(z.literal('')),
  tipo: z.string().optional(),
  esPrivada: z.boolean().optional(),
})

export const unirseComunidadSchema = z.object({
  conInvitacion: z.boolean().optional(),
})

export const responderSolicitudSchema = z.object({
  solicitudId: z.string().uuid('ID de solicitud inválido'),
  aceptar: z.boolean(),
})

export const comentarioSchema = z.object({
  contenido: z.string().min(1, 'El comentario no puede estar vacío').max(500),
  padreId: z.string().nullish(),
})

// Debe coincidir con lo que guarda ReporteController/CrearReporte (tabla sistema.reportes).
// Antes pedía `razon` y descartaba tipoContenido/motivo, así que todos los reportes fallaban.
export const reporteSchema = z.object({
  tipoContenido: z.enum(['USUARIO', 'RESENA', 'PUBLICACION', 'COMENTARIO']),
  contenidoId: z.string().min(1).max(100).optional(),
  reportadoId: z.string().min(1).max(100).optional(),
  motivo: z.string().trim().min(1).max(200),
  descripcion: z.string().trim().max(1000).optional(),
})

export const bibliotecaSchema = z.object({
  animeId: z.string().min(1),
  estado: z.string().min(1),
  calificacion: z.number().optional(),
  episodiosVistos: z.number().optional(),
  notas: z.string().optional(),
  esPrivada: z.boolean().optional(),
  notasPrivadas: z.string().max(2000).optional(),
  // Dueño de la lista compartida a la que añade un colaborador
  propietarioId: z.string().uuid().optional(),
})

export const actualizarBibliotecaSchema = z.object({
  estado: z.string().optional(),
  calificacion: z.number().optional(),
  episodiosVistos: z.number().optional(),
  notas: z.string().optional(),
})

export const coleccionSchema = z.object({
  nombre: z.string().min(1).max(100),
  descripcion: z.string().max(1000).optional(),
  esPublica: z.boolean().optional(),
})

export const coleccionAnimeSchema = z.object({
  animeId: z.string().min(1),
})

export const bibliotecaMangaSchema = z.object({
  mangaId: z.string().min(1),
  estado: z.string().min(1),
  calificacion: z.number().optional(),
  capitulosLeidos: z.number().optional(),
  volumenesLeidos: z.number().optional(),
  notas: z.string().optional(),
})

export const actualizarBibliotecaMangaSchema = z.object({
  estado: z.string().optional(),
  calificacion: z.number().optional(),
  capitulosLeidos: z.number().optional(),
  volumenesLeidos: z.number().optional(),
  notas: z.string().optional(),
})

export const plantillaSchema = z.object({
  nombre: z.string().min(1),
  configuracion: z
    .record(
      z.string(),
      z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.null()])
    )
    .optional(),
})

export const adminMerchandisingSchema = z.object({
  nombre: z.string().min(1),
  tipo: z.string().min(1),
  precio: z.number().min(0).optional(),
  url: z.string().url().optional(),
})

// === PARAMS SCHEMAS ===
export const paramsIdSchema = z.object({
  id: z.string().uuid('El ID debe ser un UUID válido'),
})

export const paramsComunidadPubSchema = z.object({
  id: z.string().uuid('El ID de comunidad debe ser válido'),
  pubId: z.string().uuid('El ID de publicación debe ser válido'),
})

export const paramsComunidadMiembroSchema = z.object({
  id: z.string().uuid('El ID de comunidad debe ser válido'),
  usuarioId: z.string().uuid('El ID de usuario debe ser válido'),
})

export const paramsDeletePubSchema = z.object({
  pubId: z.string().uuid('El ID de publicación debe ser válido'),
})

export const paramsUsuarioIdSchema = z.object({
  usuarioId: z.string().uuid('El ID de usuario debe ser válido'),
})

export const paramsColumnaIdSchema = z.object({
  columnaId: z.string().uuid('El ID de columna debe ser válido'),
})

export const paramsAnimeIdSchema = z.object({
  animeId: z.string().min(1, 'El ID de anime debe ser válido'),
})

export const emptySchema = z.object({}).strict()
export const votarEncuestaSchema = z.object({ opcionId: z.string().min(1) })
export const editarPubSchema = z.object({ contenido: z.string().min(1).max(2000) })
export const cambiarRolSchema = z.object({ rol: z.enum(['admin', 'moderador', 'miembro']) })
export const expulsarMiembroSchema = z.preprocess(
  (v) => v ?? {},
  z.object({ banear: z.boolean().optional() })
)
export const checkoutSchema = z.object({ planId: z.string().optional() })
export const dispositivoSchema = z.object({
  fcmToken: z.string().min(1),
  plataforma: z.string().optional(),
  modelo: z.string().optional(),
})
export const paramsMangaIdSchema = z.object({ mangaId: z.string().min(1) })
export const paramsPersonajeIdSchema = z.object({ personajeId: z.string().min(1) })
export const crearResenaPersonajeSchema = z.object({
  nombre: z.string().max(100).optional(),
  animeId: z.string().optional(),
  calificacion: z
    .number()
    .min(1, 'La calificación debe ser al menos 1')
    .max(10, 'La calificación debe ser como máximo 10'),
  contenido: z
    .string()
    .min(1, 'El contenido no puede estar vacío')
    .max(3000, 'El contenido excede los 3000 caracteres'),
  contieneSpoiler: z.boolean().optional(),
})
export const paramsColeccionAnimeParamsSchema = z.object({
  id: z.string().uuid('El ID de colección debe ser un UUID válido'),
  animeId: z.string().min(1, 'El ID de anime debe ser válido'),
})
export const paramsFeedTipoIdSchema = z.object({
  tipo: z.string().min(1),
  id: z.string().uuid('El ID debe ser un UUID válido'),
})
export const paramsFeedComentarioSchema = z.object({
  tipo: z.string().min(1),
  id: z.string().uuid('El ID debe ser un UUID válido'),
  comentarioId: z.string().uuid('El ID del comentario debe ser un UUID válido'),
})
export const actualizarColumnaSchema = z.object({
  nombre: z.string().min(1).max(100).optional(),
  descripcion: z.string().max(500).nullable().optional(),
  imagenUrl: safeUrl.max(2048).nullable().optional(),
  esPrivada: z.boolean().optional(),
})

export const crearColumnaSchema = z.object({
  nombre: z.string().min(1).max(100),
  descripcion: z.string().max(500).optional(),
  // Solo enlaces http(s): las portadas se suben a Storage, no se guardan como data URI
  imagenUrl: safeUrl.max(2048).optional(),
  esPrivada: z.boolean().optional(),
  filtro: z
    .record(
      z.string(),
      z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.null()])
    )
    .optional(),
})
export const aceptarInviteSchema = z.object({
  columnaId: z.string().uuid('El ID de columna debe ser un UUID válido'),
})
export const toggleRecordatorioSchema = z.object({
  animeId: z.string().min(1),
  episodio: z.number().min(1).optional(),
})

// ── Logros ──
export const paramsLogroUsuarioSchema = z.object({
  id: z.string().min(1, 'El ID de usuario es requerido'),
})

// ── Mangas ──
export const buscarMangaQuerySchema = z.object({
  busqueda: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).optional(),
})
export const paramsMangaDetalleSchema = z.object({
  externalId: z.string().min(1, 'El externalId es requerido'),
})

// ── Merchandising ──
export const searchMerchandisingQuerySchema = z.object({
  q: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  img: safeUrl.optional().or(z.literal('')),
})
export const allMerchandisingQuerySchema = z.object({
  q: z.string().max(200).optional(),
  categoria: z.string().max(100).optional(),
  anime: z.string().max(200).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})
export const mangasPorAnimeQuerySchema = z.object({
  anime: z.string().min(1, 'El parámetro anime es requerido').max(200),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})
export const tendenciasMerchandisingQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

// ── Noticias ──
export const noticiasQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional(),
})
export const noticiasProxyImageQuerySchema = z.object({
  url: safeUrl,
})

// ── Ranking ──
export const rankingQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

// ── Recomendación ──
export const paramsRecomendacionUsuarioSchema = z.object({
  usuarioId: z.string().min(1, 'El ID de usuario es requerido'),
})

// ── Kill Switches ──
export const adminKillSwitchSchema = z.object({
  feature: z.enum(['REGISTRO', 'RESENAS', 'COMUNIDADES']),
  enabled: z.boolean(),
})

// ── Términos Legales ──
// Nota: terminosVersion NO se acepta del cliente; el servidor siempre usa CURRENT_TERMS_VERSION.
export const aceptarTerminosSchema = z.object({
  edadConfirmada: z.literal(true, {
    error: 'Debes confirmar que cumples con la edad mínima',
  }),
})
