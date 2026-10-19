import 'dotenv/config'
import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import { PrismaClient } from '@prisma/client'

dotenv.config({ path: path.join(__dirname, '../.env') })

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DIRECT_URL || process.env.DATABASE_URL,
    },
  },
})

const CSV_DIR =
  process.argv[2] ||
  process.env.CSV_BACKUP_DIR ||
  path.resolve(__dirname, '../../backups/nakamacsv')

// Parser RFC 4180
function parseCSV(content: string): Array<Record<string, string | null>> {
  const rows: string[][] = []
  let currentRow: string[] = []
  let currentField = ''
  let inQuotes = false

  for (let i = 0; i < content.length; i++) {
    const char = content[i]
    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < content.length && content[i + 1] === '"') {
          currentField += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        currentField += char
      }
    } else {
      if (char === '"') {
        inQuotes = true
      } else if (char === ',') {
        currentRow.push(currentField)
        currentField = ''
      } else if (char === '\r') {
        // Ignorar CR
      } else if (char === '\n') {
        currentRow.push(currentField)
        currentField = ''
        if (currentRow.length > 1 || (currentRow.length === 1 && currentRow[0] !== '')) {
          rows.push(currentRow)
        }
        currentRow = []
      } else {
        currentField += char
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField)
    rows.push(currentRow)
  }

  if (rows.length === 0) return []
  const headers = rows[0].map((h) => h.trim())
  const result: Array<Record<string, string | null>> = []

  for (let r = 1; r < rows.length; r++) {
    const rowObj: Record<string, string | null> = {}
    const row = rows[r]
    for (let c = 0; c < headers.length; c++) {
      const header = headers[c]
      let val: string | null = row[c] ?? null
      if (val === 'null' || val === '' || val === undefined) {
        val = null
      }
      rowObj[header] = val
    }
    result.push(rowObj)
  }

  return result
}

function parseDate(val: string | null): Date | undefined {
  if (!val) return undefined
  const d = new Date(val)
  return isNaN(d.getTime()) ? undefined : d
}

async function main() {
  console.log('🚀 Iniciando restauración rápida desde', CSV_DIR)

  const animeIdMap = new Map<string, string>() // csvAnimeId -> dbAnimeId
  const userIdMap = new Map<string, string>() // csvUserId -> dbUserId

  // 1. Restaurar ANIMES (Catálogo)
  console.log('\n--- 1. Restaurando Animes ---')
  const animesFile = path.join(CSV_DIR, 'Supabase Snippet Untitled query (6).csv')
  const animesContent = fs.readFileSync(animesFile, 'utf8')
  const animesRows = parseCSV(animesContent)
  console.log(`Leídos ${animesRows.length} animes del CSV. Consultando DB existente...`)

  const dbAnimes = await prisma.anime.findMany({
    select: { id: true, externalId: true },
  })
  const dbAnimesByExt = new Map(dbAnimes.map((a) => [a.externalId, a.id]))
  const dbAnimesById = new Set(dbAnimes.map((a) => a.id))

  let animesNuevos = 0
  for (const a of animesRows) {
    if (!a.id || !a.external_id || !a.titulo) continue
    if (dbAnimesByExt.has(a.external_id)) {
      animeIdMap.set(a.id, dbAnimesByExt.get(a.external_id)!)
    } else if (dbAnimesById.has(a.id)) {
      animeIdMap.set(a.id, a.id)
    } else {
      try {
        const created = await prisma.anime.create({
          data: {
            id: a.id,
            externalId: a.external_id,
            titulo: a.titulo,
            tituloJapones: a.titulo_japones,
            tituloRomaji: a.titulo_romaji,
            imagenUrl: a.imagen_url,
            bannerUrl: a.banner_url,
            sinopsis: a.sinopsis,
            estadoEmision: a.estado_emision,
            episodios: a.episodios ? parseInt(a.episodios, 10) : null,
            duracionMin: a.duracion_min ? parseInt(a.duracion_min, 10) : null,
            temporada: a.temporada,
            anio: a.anio ? parseInt(a.anio, 10) : null,
            tipo: a.tipo,
            estudio: a.estudio,
            calificacionPromedio: a.calificacion_promedio ? parseFloat(a.calificacion_promedio) : 0,
            totalResenas: a.total_resenas ? parseInt(a.total_resenas, 10) : 0,
            totalEnListas: a.total_en_listas ? parseInt(a.total_en_listas, 10) : 0,
            autor: a.autor,
            demografia: a.demografia,
            creadoEn: parseDate(a.creado_en) ?? new Date(),
            actualizadoEn: parseDate(a.actualizado_en) ?? new Date(),
          },
        })
        animeIdMap.set(a.id, created.id)
        dbAnimesByExt.set(created.externalId, created.id)
        dbAnimesById.add(created.id)
        animesNuevos++
      } catch (err: any) {
        console.warn(`Aviso anime ${a.titulo}:`, err.message)
      }
    }
  }
  console.log(`✅ Animes mapeados: ${animeIdMap.size} (Nuevos insertados: ${animesNuevos})`)

  // 2. Restaurar USUARIOS
  console.log('\n--- 2. Restaurando Usuarios ---')
  const usersFile = path.join(CSV_DIR, 'Supabase Snippet Untitled query.csv')
  const usersContent = fs.readFileSync(usersFile, 'utf8')
  const usersRows = parseCSV(usersContent)
  console.log(`Leídos ${usersRows.length} usuarios del CSV. Consultando DB existente...`)

  const dbUsers = await prisma.usuario.findMany({
    select: { id: true, email: true, username: true },
  })
  const dbUsersById = new Map(dbUsers.map((u) => [u.id, u.id]))
  const dbUsersByEmail = new Map(dbUsers.map((u) => [u.email, u.id]))
  const dbUsersByName = new Map(dbUsers.map((u) => [u.username, u.id]))

  let usersNuevos = 0
  for (const u of usersRows) {
    if (!u.id || !u.email || !u.username) continue
    const matchedId =
      dbUsersById.get(u.id) || dbUsersByEmail.get(u.email) || dbUsersByName.get(u.username)

    if (matchedId) {
      userIdMap.set(u.id, matchedId)
      try {
        await prisma.usuario.update({
          where: { id: matchedId },
          data: {
            avatarUrl: u.avatar_url,
            bannerUrl: u.banner_url,
            marcoUrl: u.marco_url,
            bio: u.bio,
            sitioWeb: u.sitio_web,
            nombreDisplay: u.nombre_display || u.username,
          },
        })
      } catch {}
    } else {
      try {
        const created = await prisma.usuario.create({
          data: {
            id: u.id,
            email: u.email,
            username: u.username,
            nombreDisplay: u.nombre_display || u.username,
            avatarUrl: u.avatar_url,
            bannerUrl: u.banner_url,
            marcoUrl: u.marco_url,
            bio: u.bio,
            sitioWeb: u.sitio_web,
            perfilPrivado: u.perfil_privado === 'true',
            resenasPublicas: u.resenas_publicas !== 'false',
            listasPublicas: u.listas_publicas !== 'false',
            creadoEn: parseDate(u.creado_en) ?? new Date(),
            actualizadoEn: parseDate(u.actualizado_en) ?? new Date(),
            ultimoAcceso: parseDate(u.ultimo_acceso),
            rol: 'USER',
            esPremium: false,
          },
        })
        userIdMap.set(u.id, created.id)
        dbUsersById.set(created.id, created.id)
        usersNuevos++
      } catch (err: any) {
        console.warn(`Aviso usuario ${u.username}:`, err.message)
      }
    }
  }
  console.log(`✅ Usuarios mapeados: ${userIdMap.size} (Nuevos insertados: ${usersNuevos})`)

  // 3. Restaurar COLUMNAS KANBAN
  console.log('\n--- 3. Restaurando Columnas Kanban ---')
  const colFile = path.join(CSV_DIR, 'Supabase Snippet Untitled query (2).csv')
  const colContent = fs.readFileSync(colFile, 'utf8')
  const colRows = parseCSV(colContent)
  console.log(`Leídas ${colRows.length} columnas.`)

  let colNuevas = 0
  for (const c of colRows) {
    if (!c.id || !c.usuario_id || !c.nombre) continue
    const targetUserId = userIdMap.get(c.usuario_id) || c.usuario_id
    if (!dbUsersById.has(targetUserId)) continue

    try {
      await prisma.columnaKanban.upsert({
        where: { id: c.id },
        update: {},
        create: {
          id: c.id,
          usuarioId: targetUserId,
          nombre: c.nombre,
          orden: c.orden ? parseInt(c.orden, 10) : 0,
          descripcion: c.descripcion,
          imagenUrl: c.imagen_url,
          esPrivada: c.es_privada === 'true',
          creadoEn: parseDate(c.creado_en) ?? new Date(),
        },
      })
      colNuevas++
    } catch {}
  }
  console.log(`✅ Columnas kanban procesadas: ${colNuevas}`)

  // 4. Restaurar BIBLIOTECA (ListaUsuario)
  console.log('\n--- 4. Restaurando Biblioteca (ListaUsuario) ---')
  const listaFile = path.join(CSV_DIR, 'Supabase Snippet Untitled query (1).csv')
  const listaContent = fs.readFileSync(listaFile, 'utf8')
  const listaRows = parseCSV(listaContent)
  console.log(`Leídas ${listaRows.length} entradas de listas.`)

  let listasNuevas = 0
  for (const l of listaRows) {
    if (!l.id || !l.usuario_id || !l.anime_id) continue
    const targetUserId = userIdMap.get(l.usuario_id) || l.usuario_id
    const targetAnimeId = animeIdMap.get(l.anime_id) || l.anime_id

    if (!dbUsersById.has(targetUserId) || !dbAnimesById.has(targetAnimeId)) continue

    let estados: string[] = []
    if (l.estados) {
      try {
        estados = JSON.parse(l.estados)
      } catch {
        estados = [l.estados]
      }
    }

    try {
      await prisma.listaUsuario.upsert({
        where: {
          usuarioId_animeId: {
            usuarioId: targetUserId,
            animeId: targetAnimeId,
          },
        },
        update: {
          estados,
          episodiosVistos: l.episodios_vistos ? parseInt(l.episodios_vistos, 10) : 0,
          esFavorito: l.es_favorito === 'true',
          esPrivada: l.es_privada === 'true',
          notasPrivadas: l.notas_privadas,
        },
        create: {
          id: l.id,
          usuarioId: targetUserId,
          animeId: targetAnimeId,
          estados,
          episodiosVistos: l.episodios_vistos ? parseInt(l.episodios_vistos, 10) : 0,
          esFavorito: l.es_favorito === 'true',
          esPrivada: l.es_privada === 'true',
          notasPrivadas: l.notas_privadas,
          creadoEn: parseDate(l.creado_en) ?? new Date(),
          actualizadoEn: parseDate(l.actualizado_en) ?? new Date(),
        },
      })
      listasNuevas++
    } catch {}
  }
  console.log(`✅ Entradas de lista procesadas: ${listasNuevas}`)

  // 5. Restaurar RESEÑAS
  console.log('\n--- 5. Restaurando Reseñas ---')
  const resenasFile = path.join(CSV_DIR, 'Supabase Snippet Untitled query (3).csv')
  const resenasContent = fs.readFileSync(resenasFile, 'utf8')
  const resenasRows = parseCSV(resenasContent)
  console.log(`Leídas ${resenasRows.length} reseñas.`)

  let resenasNuevas = 0
  for (const r of resenasRows) {
    if (!r.id || !r.usuario_id || !r.anime_id) continue
    const targetUserId = userIdMap.get(r.usuario_id) || r.usuario_id
    const targetAnimeId = animeIdMap.get(r.anime_id) || r.anime_id

    if (!dbUsersById.has(targetUserId) || !dbAnimesById.has(targetAnimeId)) continue

    let etiquetas: string[] = []
    if (r.etiquetas) {
      try {
        etiquetas = JSON.parse(r.etiquetas)
      } catch {
        etiquetas = []
      }
    }

    try {
      await prisma.resena.upsert({
        where: {
          usuarioId_animeId: {
            usuarioId: targetUserId,
            animeId: targetAnimeId,
          },
        },
        update: {
          calificacion: r.calificacion ? parseFloat(r.calificacion) : 0,
          contenido: r.contenido,
          contieneSpoiler: r.contiene_spoiler === 'true',
          esPublica: r.es_publica !== 'false',
          etiquetas,
        },
        create: {
          id: r.id,
          usuarioId: targetUserId,
          animeId: targetAnimeId,
          calificacion: r.calificacion ? parseFloat(r.calificacion) : 0,
          contenido: r.contenido,
          contieneSpoiler: r.contiene_spoiler === 'true',
          esPublica: r.es_publica !== 'false',
          fechaVisto: parseDate(r.fecha_visto),
          etiquetas,
          totalLikes: r.total_likes ? parseInt(r.total_likes, 10) : 0,
          totalComentarios: r.total_comentarios ? parseInt(r.total_comentarios, 10) : 0,
          creadoEn: parseDate(r.creado_en) ?? new Date(),
          editadoEn: parseDate(r.editado_en),
        },
      })
      resenasNuevas++
    } catch {}
  }
  console.log(`✅ Reseñas procesadas: ${resenasNuevas}`)

  // 6. Restaurar SEGUIDORES
  console.log('\n--- 6. Restaurando Seguidores ---')
  const segFile = path.join(CSV_DIR, 'Supabase Snippet Untitled query (5).csv')
  const segContent = fs.readFileSync(segFile, 'utf8')
  const segRows = parseCSV(segContent)
  console.log(`Leídos ${segRows.length} seguidores.`)

  let segNuevos = 0
  for (const s of segRows) {
    if (!s.seguidor_id || !s.seguido_id) continue
    const sId = userIdMap.get(s.seguidor_id) || s.seguidor_id
    const dId = userIdMap.get(s.seguido_id) || s.seguido_id

    if (!dbUsersById.has(sId) || !dbUsersById.has(dId)) continue

    try {
      await prisma.seguidor.upsert({
        where: {
          seguidorId_seguidoId: {
            seguidorId: sId,
            seguidoId: dId,
          },
        },
        update: {},
        create: {
          seguidorId: sId,
          seguidoId: dId,
          estado: 'aceptado',
          creadoEn: parseDate(s.creado_en) ?? new Date(),
        },
      })
      segNuevos++
    } catch {}
  }
  console.log(`✅ Seguidores procesados: ${segNuevos}`)

  // 7. Restaurar COMUNIDADES
  console.log('\n--- 7. Restaurando Comunidades ---')
  const comFile = path.join(CSV_DIR, 'Supabase Snippet Untitled query (7).csv')
  if (fs.existsSync(comFile)) {
    const rawLines = fs.readFileSync(comFile, 'utf8').split('\n')
    let comInsertadas = 0
    for (const line of rawLines) {
      let q = line.trim()
      if (q.startsWith('"') && q.endsWith('"')) {
        q = q.slice(1, -1).replace(/""/g, '"')
      }
      if (q.toUpperCase().startsWith('INSERT INTO')) {
        try {
          await prisma.$executeRawUnsafe(q)
          comInsertadas++
        } catch {}
      }
    }
    console.log(`✅ Comunidades procesadas: ${comInsertadas}`)
  }

  // 8. Restaurar NOTICIAS
  console.log('\n--- 8. Restaurando Noticias ---')
  const notFile = path.join(CSV_DIR, 'Supabase Snippet Untitled query (8).csv')
  if (fs.existsSync(notFile)) {
    const rawLines = fs.readFileSync(notFile, 'utf8').split('\n')
    let notInsertadas = 0
    for (const line of rawLines) {
      let q = line.trim()
      if (q.startsWith('"') && q.endsWith('"')) {
        q = q.slice(1, -1).replace(/""/g, '"')
      }
      if (q.toUpperCase().startsWith('INSERT INTO')) {
        try {
          await prisma.$executeRawUnsafe(q)
          notInsertadas++
        } catch {}
      }
    }
    console.log(`✅ Noticias procesadas: ${notInsertadas}`)
  }

  console.log('\n🎉 ¡RESTAURACIÓN COMPLETADA CON ÉXITO!')
}

main()
  .catch((err) => {
    console.error('Error fatal durante la restauración:', err)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
