
import { KitsuService } from './src/infrastructure/external/kitsu/KitsuService'

async function run() {
  const service = new KitsuService();
  
  const res = await service.obtenerDetalle('43367') // Frieren
  console.log('Title:', res.titulo)
  console.log('Synopsis:', res.sinopsis)
  console.log('Translated?', (res as any).traducido)
}
run().catch(console.error)
