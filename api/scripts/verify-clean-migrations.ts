/**
 * Script de Verificación de Migraciones en Base de Datos Limpia.
 * 
 * Crea una base de datos temporal vacía, ejecuta 'prisma migrate deploy',
 * audita las 45 tablas en los 5 esquemas relacionales, valida el registro
 * de migraciones y limpia la base de datos temporal al finalizar.
 */

import { PrismaClient } from '@prisma/client'
import { execSync } from 'child_process'
import { env } from '../src/config/env'

const TEST_DB_NAME = 'nakama_clean_verify'

async function main() {
  console.log('--- 🔍 VERIFICACIÓN DE MIGRACIONES EN BASE LIMPIA ---')

  const directUrl = env.DIRECT_URL || env.DATABASE_URL
  const prismaRoot = new PrismaClient({
    datasources: { db: { url: directUrl } },
  })

  try {
    console.log('✅ Conectado a PostgreSQL host')
    // 1. Terminar conexiones activas si la base ya existía y borrarla
    await prismaRoot.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${TEST_DB_NAME} WITH (FORCE);`)
    console.log(`✅ Base previa eliminada si existía`)


    // 2. Crear base de datos vacía
    await prismaRoot.$executeRawUnsafe(`CREATE DATABASE ${TEST_DB_NAME};`)
    console.log(`✅ Base de datos limpia creada: ${TEST_DB_NAME}`)
  } finally {
    await prismaRoot.$disconnect()
  }

  // 3. Construir connection string para la nueva base de datos limpia
  const parsed = new URL(directUrl)
  parsed.pathname = `/${TEST_DB_NAME}`
  const testDbUrl = parsed.toString()

  console.log(`🚀 Ejecutando 'prisma migrate deploy' contra base limpia...`)
  execSync(
    'pnpm exec prisma migrate deploy --schema=src/infrastructure/database/prisma/schema.prisma',
    {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_URL: testDbUrl, DIRECT_URL: testDbUrl },
      stdio: 'inherit',
    }
  )

  // 4. Auditar tablas en los 5 esquemas del modelo
  const prismaTest = new PrismaClient({
    datasources: { db: { url: testDbUrl } },
  })

  try {
    const resTablas = await prismaTest.$queryRawUnsafe<Array<{ table_schema: string; table_name: string }>>(`
      SELECT table_schema, table_name 
      FROM information_schema.tables 
      WHERE table_schema IN ('catalogo', 'comunidad', 'contenido', 'sistema', 'social')
      ORDER BY table_schema, table_name;
    `)

    console.log(`\n📋 Tablas creadas por migración (${resTablas.length} encontradas):`)
    const tablasPorEsquema: Record<string, string[]> = {}
    for (const r of resTablas) {
      tablasPorEsquema[r.table_schema] = tablasPorEsquema[r.table_schema] || []
      tablasPorEsquema[r.table_schema].push(r.table_name)
    }

    for (const [esquema, tablas] of Object.entries(tablasPorEsquema)) {
      console.log(`  [${esquema}] (${tablas.length} tablas):`)
      for (const t of tablas) {
        console.log(`    - ${esquema}.${t}`)
      }
    }

    // 5. Verificar que comunidad_solicitudes esté presente
    const hasSolicitudes = resTablas.some(
      (r) => r.table_schema === 'comunidad' && r.table_name === 'comunidad_solicitudes'
    )
    if (!hasSolicitudes) {
      throw new Error('❌ Fallo crítico: Falta la tabla comunidad.comunidad_solicitudes')
    }
    console.log('\n✅ Tabla crítica verificada: comunidad.comunidad_solicitudes está presente')

    // 6. Verificar _prisma_migrations
    const resMig = await prismaTest.$queryRawUnsafe<Array<{ migration_name: string; finished_at: Date; rolled_back_at: Date | null }>>(`
      SELECT migration_name, finished_at, rolled_back_at 
      FROM "_prisma_migrations" 
      ORDER BY finished_at ASC;
    `)
    console.log(`\n📦 Migraciones aplicadas (${resMig.length}):`)
    for (const m of resMig) {
      console.log(`  - ${m.migration_name} [Finalizada: ${m.finished_at ? 'OK' : 'FAIL'}, Rolled back: ${m.rolled_back_at ?? 'Ninguno'}]`)
    }

    if (resTablas.length !== 45) {
      throw new Error(`❌ Esperadas 45 tablas de los modelos, encontradas ${resTablas.length}`)
    }
    console.log(`\n🎉 45 DE 45 TABLAS VERIFICADAS SATISFACTORIAMENTE EN BASE LIMPIA (100% COBERTURA)`)

    // 7. Verificar que el índice de reseñas recientes lo crea una migración
    const idx = await prismaTest.$queryRawUnsafe<Array<{ indexdef: string }>>(`
      SELECT indexdef FROM pg_indexes
      WHERE schemaname = 'contenido' AND tablename = 'resenas'
        AND indexname = 'resenas_es_publica_creado_en_idx';
    `)
    if (idx.length === 0) {
      throw new Error('❌ Falta el índice contenido.resenas(es_publica, creado_en) en la base limpia')
    }
    console.log(`✅ Índice verificado: ${idx[0].indexdef}`)

    // 8. Verificar que el índice de outbox (estado, reclamado_en) lo crea una migración
    const idxOutbox = await prismaTest.$queryRawUnsafe<Array<{ indexdef: string }>>(`
      SELECT indexdef FROM pg_indexes
      WHERE schemaname = 'sistema' AND tablename = 'outbox_events'
        AND indexname = 'outbox_events_estado_reclamado_en_idx';
    `)
    if (idxOutbox.length === 0) {
      throw new Error('❌ Falta el índice sistema.outbox_events(estado, reclamado_en) en la base limpia')
    }
    console.log(`✅ Índice verificado: ${idxOutbox[0].indexdef}`)
  } finally {
    await prismaTest.$disconnect()

    // 8. Limpieza garantizada
    const prismaCleanup = new PrismaClient({
      datasources: { db: { url: directUrl } },
    })
    try {
      await prismaCleanup.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${TEST_DB_NAME} WITH (FORCE);`)
      console.log(`🧹 Base temporal ${TEST_DB_NAME} eliminada correctamente.`)
    } catch (e) {
      console.warn(`⚠️ Error durante limpieza de base temporal:`, e)
    } finally {
      await prismaCleanup.$disconnect()
    }
  }

  console.log('\n✅ VERIFICACIÓN DE MIGRACIONES EN BASE LIMPIA COMPLETADA CON ÉXITO.')
}

main().catch((err) => {
  console.error('❌ Error durante la verificación:', err)
  process.exit(1)
})
