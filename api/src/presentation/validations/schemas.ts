import { z } from 'zod'

export const registrarUsuarioSchema = z.object({
  id: z.string().min(1, 'El ID de Supabase es requerido'),
  email: z.string().email('Email inválido'),
  username: z
    .string()
    .min(3, 'El username debe tener al menos 3 caracteres')
    .max(20, 'El username es muy largo'),
  nombreDisplay: z.string().min(1, 'El nombre display es requerido').max(50, 'Nombre muy largo'),
  avatarUrl: z.string().url().optional().or(z.literal('')),
})

export const actualizarPerfilSchema = z.object({
  username: z.string().min(3).max(20).optional(),
  nombreDisplay: z.string().min(1).max(50).optional(),
  avatarUrl: z.string().url().optional().or(z.literal('')),
  bannerUrl: z.string().url().optional().or(z.literal('')),
  marcoUrl: z.string().url().optional().or(z.literal('')),
  bio: z.string().max(500).optional(),
  sitioWeb: z.string().url().optional().or(z.literal('')),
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
  imagenUrl: z.string().url().optional().or(z.literal('')),
  titulo: z.string().max(200).optional(),
  seccion: z.string().optional(),
})

export const crearComunidadSchema = z.object({
  nombre: z.string().min(3, 'El nombre debe tener al menos 3 caracteres').max(50),
  descripcion: z.string().max(2000).optional(),
  imagenUrl: z.string().url().optional().or(z.literal('')),
  bannerUrl: z.string().url().optional().or(z.literal('')),
  tipo: z.string().optional(),
})

export const comentarioSchema = z.object({
  contenido: z.string().min(1, 'El comentario no puede estar vacío').max(500),
  padreId: z.string().nullish(),
})
