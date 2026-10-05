import fs from 'fs'
import path from 'path'
import { execSync } from 'child_process'

const apiPath = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api'
const files = [
  'src/infrastructure/repositories/PrismaFeedRepository.ts',
  'src/infrastructure/repositories/PrismaListaMangaRepository.ts',
  'src/infrastructure/repositories/PrismaListaRepository.ts',
  'src/infrastructure/repositories/PrismaNotificacionRepository.ts',
  'src/infrastructure/repositories/PrismaResenaRepository.ts',
  'src/infrastructure/repositories/PrismaUsuarioRepository.ts',
  'src/infrastructure/scripts/seed-popular-mangas.ts',
  'src/infrastructure/services/FirebaseService.ts',
  'src/infrastructure/websocket/SocketServer.ts',
  'src/presentation/controllers/__tests__/ResenaController.test.ts',
  'src/presentation/controllers/__tests__/UsuarioController.test.ts',
]

function fixFile(relPath) {
  const fullPath = path.join(apiPath, relPath)
  if (!fs.existsSync(fullPath)) return

  let content = fs.readFileSync(fullPath, 'utf8')
  
  // catch (e: any) -> catch (e: unknown)
  content = content.replace(/catch\s*\(\s*([a-zA-Z0-9_]+)\s*:\s*any\s*\)/g, 'catch ($1: unknown)')
  
  // : any -> : unknown
  // Be careful with replacing all : any
  content = content.replace(/:\s*any/g, ': unknown')
  
  // Promise<any[]> -> Promise<unknown[]>
  content = content.replace(/Promise<any\[\]>/g, 'Promise<unknown[]>')

  // as any -> as unknown
  content = content.replace(/as any/g, 'as unknown')
  
  // any[] -> unknown[]
  content = content.replace(/any\[\]/g, 'unknown[]')

  fs.writeFileSync(fullPath, content)
  console.log('Fixed', relPath)
}

files.forEach(fixFile)

try {
  execSync('npm run lint -w @nakama/api -- --quiet', { stdio: 'inherit' })
} catch (e) {
  console.log('Lint still failing')
}
