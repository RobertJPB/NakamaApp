import fs from 'fs'
import path from 'path'
import { execSync } from 'child_process'

const apiPath = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api'
const files = [
  'src/infrastructure/external/kitsu/KitsuMangaFetcher.ts',
  'src/infrastructure/external/kitsu/KitsuMapper.ts',
  'src/infrastructure/external/kitsu/KitsuUtils.ts',
  'src/infrastructure/repositories/PrismaAnimeRepository.ts',
  'src/infrastructure/repositories/PrismaBibliotecaRepository.ts',
  'src/infrastructure/repositories/PrismaColeccionRepository.ts',
  'src/infrastructure/repositories/PrismaComunidadRepository.ts',
  'src/infrastructure/repositories/PrismaFeedRepository.ts',
  'src/infrastructure/repositories/PrismaListaMangaRepository.ts',
  'src/infrastructure/repositories/PrismaListaRepository.ts',
  'src/infrastructure/repositories/PrismaNotificacionRepository.ts',
  'src/infrastructure/repositories/PrismaResenaRepository.ts',
  'src/infrastructure/repositories/PrismaUsuarioRepository.ts',
  'src/infrastructure/scripts/seed-popular-mangas.ts',
  'src/infrastructure/services/FirebaseService.ts',
  'src/infrastructure/websocket/SocketServer.ts',
  'src/presentation/controllers/AdminMerchController.ts',
  'src/presentation/controllers/__tests__/ResenaController.test.ts',
  'src/presentation/controllers/__tests__/UsuarioController.test.ts',
]

function fixFile(relPath) {
  const fullPath = path.join(apiPath, relPath)
  if (!fs.existsSync(fullPath)) return

  let content = fs.readFileSync(fullPath, 'utf8')
  
  // Just blindly replace any with unknown for now
  content = content.replace(/\bany\b/g, 'unknown')

  fs.writeFileSync(fullPath, content)
  console.log('Fixed', relPath)
}

files.forEach(fixFile)
