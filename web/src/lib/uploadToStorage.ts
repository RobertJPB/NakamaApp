import { supabase } from './supabase'

/**
 * Sube un archivo a Supabase Storage y devuelve la URL pública.
 *
 * @param bucket  Nombre del bucket (debe existir y tener RLS adecuada)
 * @param path    Ruta dentro del bucket, ej: "userId/avatar.webp"
 * @param file    El objeto File a subir
 * @returns       URL pública permanente del archivo
 */
export async function uploadToStorage(
  bucket: string,
  path: string,
  file: File
): Promise<string> {
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { upsert: true, contentType: file.type })

  if (error) throw new Error(`Error al subir imagen: ${error.message}`)

  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}

/**
 * Genera un path único usando el timestamp para evitar colisiones de caché.
 */
export function buildStoragePath(userId: string, prefix: string, file: File): string {
  const ext = file.name.split('.').pop() || 'webp'
  return `${userId}/${prefix}-${Date.now()}.${ext}`
}
