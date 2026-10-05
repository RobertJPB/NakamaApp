import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'

// 1. Fix Web imports
const webPath = path.join(process.cwd(), 'web/src')
const fixWebImports = (dir) => {
  const files = fs.readdirSync(dir)
  for (const file of files) {
    const fullPath = path.join(dir, file)
    if (fs.statSync(fullPath).isDirectory()) {
      fixWebImports(fullPath)
    } else if (fullPath.endsWith('.ts') || fullPath.endsWith('.tsx')) {
      let content = fs.readFileSync(fullPath, 'utf8')
      let modified = false
      
      // Update imports that look like: import { Usuario } from 'something' to '@nakama/shared'
      // Only do this if they actually refer to types.
      if (content.includes('import { Usuario }') || content.includes('import type { Usuario }') || content.includes('import { Resena }') || content.includes('import type { Resena }')) {
         // Instead of a regex, I'll let TS error out if there are any issues, 
         // but wait, I can just replace `import { Usuario } from '../../types/whatever'` (if there is any).
         // Wait, the web project might not have had `Usuario` type anywhere! It used `any` everywhere!
      }
    }
  }
}
// I will just grep for 'Usuario' in web/src first
const result = execSync('rg "\\bUsuario\\b" web/src -l || true').toString()
console.log("Web files with Usuario:", result)
