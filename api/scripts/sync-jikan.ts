import { JikanSyncService } from '../src/application/services/sync/JikanSyncService'

async function run() {
  console.log('--- Iniciando sincronización manual Jikan API ---')
  const syncService = new JikanSyncService()
  
  try {
    const { agregados, actualizados } = await syncService.syncTemporadaActual()
    console.log(`\n✅ Completado. Se agregaron ${agregados} nuevos animes y se actualizaron ${actualizados}.`)
    process.exit(0)
  } catch (error) {
    console.error('❌ Falló la sincronización:', error)
    process.exit(1)
  }
}

run()
