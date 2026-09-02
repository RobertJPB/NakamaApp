import { container } from './src/infrastructure/container'
import { KitsuService } from './src/infrastructure/external/kitsu/KitsuService'

async function run() {
  const service = new KitsuService();
  
  // Monkey patch console to intercept inside KitsuService if needed, or just let it print
  const res = await service.buscarPersonajes('jujutsu kaisen')
  console.log('Result count:', res.length)
  console.log(res.map(c => c.nombre).slice(0, 10))
}
run().catch(console.error)
