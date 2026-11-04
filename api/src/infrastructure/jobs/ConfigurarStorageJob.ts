import { prisma } from '../database/prisma/client'
import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { env } from '../../config/env'
import { logger } from '../../utils/logger'

// Buckets en los que la web sube imágenes directamente (ver web/src/lib/uploadToStorage.ts)
const BUCKETS = ['publicaciones', 'plantillas']
const TIPOS_IMAGEN = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const LIMITE_BYTES = 5 * 1024 * 1024

const DATA_URI = /^data:(image\/([a-z0-9.+-]+));base64,(.+)$/i

// Cada usuario solo puede escribir en la carpeta con su id: "<userId>/archivo.ext".
// La lectura es pública porque los buckets son públicos.
const POLITICAS: { nombre: string; sql: string }[] = [
  {
    nombre: 'nakama_subir_en_carpeta_propia',
    sql: `CREATE POLICY nakama_subir_en_carpeta_propia ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (bucket_id IN ('publicaciones', 'plantillas') AND (storage.foldername(name))[1] = auth.uid()::text)`,
  },
  {
    nombre: 'nakama_leer_carpeta_propia',
    sql: `CREATE POLICY nakama_leer_carpeta_propia ON storage.objects FOR SELECT TO authenticated
      USING (bucket_id IN ('publicaciones', 'plantillas') AND (storage.foldername(name))[1] = auth.uid()::text)`,
  },
  {
    nombre: 'nakama_actualizar_carpeta_propia',
    sql: `CREATE POLICY nakama_actualizar_carpeta_propia ON storage.objects FOR UPDATE TO authenticated
      USING (bucket_id IN ('publicaciones', 'plantillas') AND (storage.foldername(name))[1] = auth.uid()::text)`,
  },
  {
    nombre: 'nakama_borrar_carpeta_propia',
    sql: `CREATE POLICY nakama_borrar_carpeta_propia ON storage.objects FOR DELETE TO authenticated
      USING (bucket_id IN ('publicaciones', 'plantillas') AND (storage.foldername(name))[1] = auth.uid()::text)`,
  },
]

export interface ResultadoConfigurarStorage {
  bucketsCreados: string[]
  politicasCreadas: string[]
  avataresMigrados: number
  avataresFallidos: number
}

/**
 * Deja Supabase Storage listo para la web (buckets y permisos) y pasa a Storage los avatares
 * antiguos guardados como data URI en la base de datos. Es idempotente: se puede repetir.
 */
export class ConfigurarStorageJob {
  private static supabaseAdmin: SupabaseClient | null = null

  private static getAdminClient(): SupabaseClient | null {
    if (!this.supabaseAdmin && env.SUPABASE_SERVICE_ROLE_KEY) {
      this.supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    }
    return this.supabaseAdmin
  }

  static async execute(): Promise<ResultadoConfigurarStorage> {
    const admin = this.getAdminClient()
    if (!admin) throw new Error('SUPABASE_SERVICE_ROLE_KEY no está configurado')

    const bucketsCreados = await this.asegurarBuckets(admin)
    const politicasCreadas = await this.asegurarPoliticas()
    const { migrados, fallidos } = await this.migrarAvatares(admin)

    const resultado = {
      bucketsCreados,
      politicasCreadas,
      avataresMigrados: migrados,
      avataresFallidos: fallidos,
    }
    logger.info(resultado, '[ConfigurarStorageJob] Storage configurado')
    return resultado
  }

  private static async asegurarBuckets(admin: SupabaseClient): Promise<string[]> {
    const { data: existentes, error } = await admin.storage.listBuckets()
    if (error) throw new Error(`No se pudieron listar los buckets: ${error.message}`)

    const creados: string[] = []
    for (const bucket of BUCKETS) {
      if (existentes?.some((b) => b.id === bucket)) continue
      const { error: errCrear } = await admin.storage.createBucket(bucket, {
        public: true,
        fileSizeLimit: LIMITE_BYTES,
        allowedMimeTypes: TIPOS_IMAGEN,
      })
      if (errCrear) throw new Error(`No se pudo crear el bucket ${bucket}: ${errCrear.message}`)
      creados.push(bucket)
    }
    return creados
  }

  private static async asegurarPoliticas(): Promise<string[]> {
    const existentes = await prisma.$queryRaw<{ policyname: string }[]>`
      SELECT policyname FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'`
    const nombres = new Set(existentes.map((p) => p.policyname))

    const creadas: string[] = []
    for (const politica of POLITICAS) {
      if (nombres.has(politica.nombre)) continue
      await prisma.$executeRawUnsafe(politica.sql)
      creadas.push(politica.nombre)
    }
    return creadas
  }

  private static async migrarAvatares(
    admin: SupabaseClient
  ): Promise<{ migrados: number; fallidos: number }> {
    const usuarios = await prisma.usuario.findMany({
      where: { avatarUrl: { startsWith: 'data:' } },
      select: { id: true, avatarUrl: true },
    })

    let migrados = 0
    let fallidos = 0
    for (const usuario of usuarios) {
      const match = DATA_URI.exec(usuario.avatarUrl ?? '')
      if (!match) {
        fallidos++
        continue
      }
      const [, tipo, subtipo, base64] = match
      const extension = subtipo === 'jpeg' ? 'jpg' : subtipo.replace(/[^a-z0-9]/gi, '')
      const ruta = `${usuario.id}/avatar-${Date.now()}.${extension}`

      const { error } = await admin.storage
        .from('publicaciones')
        .upload(ruta, Buffer.from(base64, 'base64'), { contentType: tipo, upsert: true })
      if (error) {
        logger.warn(
          { err: error.message, userId: usuario.id },
          '[ConfigurarStorageJob] No se pudo subir el avatar'
        )
        fallidos++
        continue
      }

      const { data } = admin.storage.from('publicaciones').getPublicUrl(ruta)
      await prisma.usuario.update({
        where: { id: usuario.id },
        data: { avatarUrl: data.publicUrl },
      })
      migrados++
    }
    return { migrados, fallidos }
  }
}
