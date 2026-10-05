import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'

// 1. Revert container split
try {
  execSync('git restore api/src/infrastructure/container.ts', { stdio: 'inherit' })
  execSync('git clean -fd api/src/infrastructure/container', { stdio: 'inherit' })
} catch (e) {
  console.log("Git error:", e)
}

// 2. Fix container.ts and controllers importing Prisma suffixed files
const fixImports = (dir) => {
  const files = fs.readdirSync(dir)
  for (const file of files) {
    const fullPath = path.join(dir, file)
    if (fs.statSync(fullPath).isDirectory()) {
      fixImports(fullPath)
    } else if (fullPath.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8')
      let modified = false
      if (content.includes('BibliotecaUseCasesPrisma')) {
        content = content.replace(/BibliotecaUseCasesPrisma/g, 'BibliotecaUseCases')
        modified = true
      }
      if (content.includes('ResenaUseCasesPrisma')) {
        content = content.replace(/ResenaUseCasesPrisma/g, 'ResenaUseCases')
        modified = true
      }
      if (modified) {
        fs.writeFileSync(fullPath, content)
        console.log("Fixed imports in", fullPath)
      }
    }
  }
}
fixImports(path.join(process.cwd(), 'api/src/presentation/controllers'))
fixImports(path.join(process.cwd(), 'api/src/infrastructure'))

// 3. Fix AnimeController jikanCache
const animeCtrlPath = path.join(process.cwd(), 'api/src/presentation/controllers/AnimeController.ts')
if (fs.existsSync(animeCtrlPath)) {
  let content = fs.readFileSync(animeCtrlPath, 'utf8')
  content = content.replace(/jikanCache/g, 'this.animeCache')
  fs.writeFileSync(animeCtrlPath, content)
  console.log("Fixed AnimeController jikanCache")
}

// 4. Fix Resena types in shared
const resenaTypesPath = path.join(process.cwd(), 'packages/shared/src/types/resena.types.ts')
if (fs.existsSync(resenaTypesPath)) {
  let content = fs.readFileSync(resenaTypesPath, 'utf8')
  content = content.replace(
    'export interface ResenaFeedDTO extends Resena {',
    'export interface ResenaFeedDTO extends Omit<Resena, "usuario" | "anime"> {'
  )
  content = content.replace("import { Anime } from './anime.types'", "import type { AnimeDetalle } from './anime.types'\ntype Anime = AnimeDetalle | any;")
  fs.writeFileSync(resenaTypesPath, content)
  console.log("Fixed resena.types.ts")
}

