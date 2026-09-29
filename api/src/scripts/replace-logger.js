const fs = require('fs')
const path = require('path')

const directories = [
  'src/presentation/controllers',
  'src/application/services',
  'src/presentation/jobs',
  'src/presentation/middlewares',
  'src/infrastructure/repositories'
]

function getRelativePath(fromDir) {
  const parts = fromDir.split('/')
  const depth = parts.length - 2 // api/src/... 
  let rel = ''
  for (let i = 0; i < depth; i++) {
    rel += '../'
  }
  return rel + 'utils/logger'
}

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8')
  if (content.includes('console.log') || content.includes('console.error')) {
    content = content.replace(/console\.log/g, 'logger.info')
    content = content.replace(/console\.error/g, 'logger.error')
    content = content.replace(/console\.warn/g, 'logger.warn')
    
    if (!content.includes('import { logger }')) {
      const dirPath = path.dirname(filePath).replace(/\\/g, '/')
      const relPath = getRelativePath(dirPath)
      const importStatement = `import { logger } from '${relPath}'\n`
      content = importStatement + content
    }
    fs.writeFileSync(filePath, content, 'utf8')
    console.log(`Updated ${filePath}`)
  }
}

function walkDir(dir) {
  const files = fs.readdirSync(dir)
  for (const file of files) {
    const filePath = path.join(dir, file)
    const stat = fs.statSync(filePath)
    if (stat.isDirectory()) {
      walkDir(filePath)
    } else if (filePath.endsWith('.ts')) {
      processFile(filePath)
    }
  }
}

directories.forEach(d => walkDir(path.join(__dirname, '../../', d)))
